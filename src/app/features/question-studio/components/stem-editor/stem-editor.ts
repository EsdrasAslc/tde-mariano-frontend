import {
  Component,
  computed,
  ElementRef,
  inject,
  input,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import {
  CODE_LANGUAGES,
  CodeLanguageId,
  normalizeCodeLanguage,
  renderMarkdownWithKatex,
} from '../../markdown-latex.util';
import { AttachedFile, QuestionTemplateItem } from '../../question-studio.models';

type EditorTab = 'write' | 'preview';
type ToolbarAction = 'bold' | 'italic' | 'code' | 'code-block' | 'latex' | 'table' | 'image';

interface FencedBlockMatch {
  readonly openLineStart: number;
  readonly openLineEnd: number;
  readonly language: CodeLanguageId;
}

const INDENT = '  ';

@Component({
  selector: 'app-stem-editor',
  templateUrl: './stem-editor.html',
  styleUrl: './stem-editor.css',
})
export class StemEditor {
  private readonly sanitizer = inject(DomSanitizer);

  readonly stem = model.required<string>();
  readonly attachments = input.required<readonly AttachedFile[]>();
  readonly templates = input<readonly QuestionTemplateItem[]>([]);
  readonly isSavingTemplate = input(false);

  readonly addFiles = output<readonly File[]>();
  readonly removeAttachment = output<string>();
  readonly updateAttachmentCaption = output<{ readonly id: string; readonly caption: string }>();
  readonly saveTemplate = output<{
    readonly name: string;
    readonly category: string;
    readonly description: string;
    readonly body: string;
  }>();
  readonly deleteTemplate = output<number>();

  protected readonly codeLanguages = CODE_LANGUAGES;
  protected readonly activeTab = signal<EditorTab>('write');
  protected readonly isDragging = signal(false);
  protected readonly selectedLanguage = signal<CodeLanguageId>('java');
  protected readonly activeCodeBlock = signal<FencedBlockMatch | null>(null);

  // Personal Templates popover state
  protected readonly templatesOpen = signal(false);
  protected readonly saveTemplateFormOpen = signal(false);
  protected readonly newTemplateName = signal('');
  protected readonly newTemplateDescription = signal('');

  private readonly textareaRef = viewChild<ElementRef<HTMLTextAreaElement>>('stemTextarea');
  private readonly fileInputRef = viewChild<ElementRef<HTMLInputElement>>('fileInput');

  protected readonly previewHtml = computed<SafeHtml>(() =>
    this.sanitizer.bypassSecurityTrustHtml(
      renderMarkdownWithKatex(this.stem(), this.attachments()),
    ),
  );

  // Attachments not yet embedded inline via attachment:<id> still render as real figures below the stem
  protected readonly standaloneAttachments = computed<readonly AttachedFile[]>(() => {
    const text = this.stem();
    return this.attachments().filter((att) => !text.includes(`attachment:${att.id}`));
  });

  protected switchTab(tab: EditorTab): void {
    this.activeTab.set(tab);
  }

  protected toggleTemplatesPopover(): void {
    this.templatesOpen.update((open) => !open);
    if (!this.templatesOpen()) {
      this.saveTemplateFormOpen.set(false);
    }
  }

  protected closeTemplatesPopover(): void {
    this.templatesOpen.set(false);
    this.saveTemplateFormOpen.set(false);
  }

  protected applyTemplate(template: QuestionTemplateItem): void {
    const current = this.stem().trim();
    const next = current ? `${current}\n\n${template.body}` : template.body;
    this.stem.set(next);
    this.activeTab.set('write');
    this.closeTemplatesPopover();
  }

  protected openSaveTemplateForm(): void {
    this.saveTemplateFormOpen.set(true);
  }

  protected onNewTemplateNameInput(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLInputElement) {
      this.newTemplateName.set(target.value);
    }
  }

  protected onNewTemplateDescriptionInput(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLInputElement) {
      this.newTemplateDescription.set(target.value);
    }
  }

  protected submitNewTemplate(): void {
    const name = this.newTemplateName().trim();
    const body = this.stem().trim();
    if (!name || !body || this.isSavingTemplate()) {
      return;
    }

    this.saveTemplate.emit({
      name,
      category: 'Personalizado',
      description: this.newTemplateDescription().trim(),
      body,
    });
    this.newTemplateName.set('');
    this.newTemplateDescription.set('');
    this.saveTemplateFormOpen.set(false);
  }

  protected onCaptionInput(attachmentId: string, event: Event): void {
    const target = event.target;
    if (target instanceof HTMLInputElement) {
      this.updateAttachmentCaption.emit({ id: attachmentId, caption: target.value });
    }
  }

  protected insertAttachmentInline(file: AttachedFile): void {
    if (this.activeTab() !== 'write') {
      this.activeTab.set('write');
    }

    const caption = (file.caption || file.name).trim();
    const snippet = `\n![${caption}](attachment:${file.id})\n`;
    const textarea = this.textareaRef()?.nativeElement;
    const current = this.stem();
    const start = textarea?.selectionStart ?? current.length;
    const end = textarea?.selectionEnd ?? current.length;

    const updated = current.slice(0, start) + snippet + current.slice(end);
    this.stem.set(updated);

    if (textarea) {
      queueMicrotask(() => {
        const nextPos = start + snippet.length;
        textarea.focus();
        textarea.setSelectionRange(nextPos, nextPos);
      });
    }
  }

  protected onStemInput(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLTextAreaElement) {
      this.stem.set(target.value);
      this.syncActiveCodeBlock(target);
    }
  }

  protected onCursorChange(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLTextAreaElement) {
      this.syncActiveCodeBlock(target);
    }
  }

  protected onLanguageSelect(event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLSelectElement)) {
      return;
    }

    const nextLang = target.value as CodeLanguageId;
    this.selectedLanguage.set(nextLang);

    const activeBlock = this.activeCodeBlock();
    if (!activeBlock) {
      return;
    }

    const current = this.stem();
    const textarea = this.textareaRef()?.nativeElement;
    const prevStart = textarea?.selectionStart ?? activeBlock.openLineEnd;
    const prevEnd = textarea?.selectionEnd ?? activeBlock.openLineEnd;

    const oldHeader = current.slice(activeBlock.openLineStart, activeBlock.openLineEnd);
    const newHeader = '```' + nextLang;
    const delta = newHeader.length - oldHeader.length;

    const updated =
      current.slice(0, activeBlock.openLineStart) +
      newHeader +
      current.slice(activeBlock.openLineEnd);

    this.stem.set(updated);
    this.activeCodeBlock.set({
      openLineStart: activeBlock.openLineStart,
      openLineEnd: activeBlock.openLineStart + newHeader.length,
      language: nextLang,
    });

    if (textarea) {
      queueMicrotask(() => {
        const nextStart =
          prevStart > activeBlock.openLineStart
            ? Math.max(activeBlock.openLineStart, prevStart + delta)
            : prevStart;
        const nextEnd =
          prevEnd > activeBlock.openLineStart
            ? Math.max(activeBlock.openLineStart, prevEnd + delta)
            : prevEnd;
        textarea.focus();
        textarea.setSelectionRange(nextStart, nextEnd);
      });
    }
  }

  protected onTextareaKeydown(event: KeyboardEvent): void {
    const target = event.target;
    if (!(target instanceof HTMLTextAreaElement)) {
      return;
    }

    if (event.key === 'Escape') {
      target.blur();
      return;
    }

    if (event.key === 'Tab') {
      event.preventDefault();
      this.handleTabIndent(target, event.shiftKey);
      return;
    }

    if (event.key === 'Enter' && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const handled = this.handleEnterAutoIndent(target);
      if (handled) {
        event.preventDefault();
      }
    }
  }

  protected applyToolbar(action: ToolbarAction): void {
    if (action === 'image') {
      this.openFilePicker();
      return;
    }

    if (this.activeTab() !== 'write') {
      this.activeTab.set('write');
    }

    const textarea = this.textareaRef()?.nativeElement;
    const current = this.stem();
    const start = textarea?.selectionStart ?? current.length;
    const end = textarea?.selectionEnd ?? current.length;
    const selected = current.slice(start, end);

    let snippet = '';
    let selectionStartOffset = 0;
    let selectionEndOffset = 0;

    switch (action) {
      case 'bold': {
        const inner = selected || 'texto em negrito';
        snippet = `**${inner}**`;
        selectionStartOffset = 2;
        selectionEndOffset = 2 + inner.length;
        break;
      }
      case 'italic': {
        const inner = selected || 'texto em itálico';
        snippet = `*${inner}*`;
        selectionStartOffset = 1;
        selectionEndOffset = 1 + inner.length;
        break;
      }
      case 'code': {
        const inner = selected || 'codigo';
        snippet = `\`${inner}\``;
        selectionStartOffset = 1;
        selectionEndOffset = 1 + inner.length;
        break;
      }
      case 'code-block': {
        const lang = this.selectedLanguage();
        const placeholder = selected || this.getLanguagePlaceholder(lang);
        const prefix = start > 0 && current[start - 1] !== '\n' ? '\n' : '';
        const openFence = `${prefix}\`\`\`${lang}\n`;
        snippet = `${openFence}${placeholder}\n\`\`\`\n`;
        selectionStartOffset = openFence.length;
        selectionEndOffset = openFence.length + placeholder.length;
        break;
      }
      case 'latex': {
        if (selected) {
          snippet = `$$${selected}$$`;
          selectionStartOffset = snippet.length;
          selectionEndOffset = snippet.length;
        } else {
          const formula = 'V_{\\text{eff}}(r) = \\frac{\\ell^2}{2mr^2}';
          const open = '\n$$\n';
          snippet = `${open}${formula}\n$$\n`;
          selectionStartOffset = open.length;
          selectionEndOffset = open.length + formula.length;
        }
        break;
      }
      case 'table': {
        snippet =
          '\n| Grandeza | Símbolo | Unidade |\n| --- | --- | --- |\n| Massa | $m$ | $\\text{kg}$ |\n';
        selectionStartOffset = snippet.length;
        selectionEndOffset = snippet.length;
        break;
      }
    }

    const updated = current.slice(0, start) + snippet + current.slice(end);
    this.stem.set(updated);

    if (textarea) {
      queueMicrotask(() => {
        textarea.focus();
        textarea.setSelectionRange(start + selectionStartOffset, start + selectionEndOffset);
        this.syncActiveCodeBlock(textarea);
      });
    }
  }

  protected openFilePicker(): void {
    this.fileInputRef()?.nativeElement.click();
  }

  protected onFileSelected(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLInputElement && target.files && target.files.length > 0) {
      this.addFiles.emit(Array.from(target.files));
      target.value = '';
    }
  }

  protected onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.isDragging.set(true);
  }

  protected onDragLeave(event: DragEvent): void {
    event.preventDefault();
    this.isDragging.set(false);
  }

  protected onDrop(event: DragEvent): void {
    event.preventDefault();
    this.isDragging.set(false);
    const files = event.dataTransfer?.files;
    if (files && files.length > 0) {
      this.addFiles.emit(Array.from(files));
    }
  }

  private handleTabIndent(textarea: HTMLTextAreaElement, isOutdent: boolean): void {
    const value = this.stem();
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const hasMultilineSelection = start !== end && value.slice(start, end).includes('\n');

    if (!isOutdent && !hasMultilineSelection) {
      const updated = value.slice(0, start) + INDENT + value.slice(end);
      this.stem.set(updated);
      queueMicrotask(() => {
        const nextPos = start + INDENT.length;
        textarea.setSelectionRange(nextPos, nextPos);
        this.syncActiveCodeBlock(textarea);
      });
      return;
    }

    const lineStart = value.lastIndexOf('\n', Math.max(0, start - 1)) + 1;
    const lineEndIndex = value.indexOf('\n', end);
    const blockEnd = lineEndIndex === -1 ? value.length : lineEndIndex;

    const block = value.slice(lineStart, blockEnd);
    const lines = block.split('\n');

    let firstLineDelta = 0;
    let totalDelta = 0;

    const transformed = lines.map((line, index) => {
      if (!isOutdent) {
        if (index === 0) {
          firstLineDelta = INDENT.length;
        }
        totalDelta += INDENT.length;
        return INDENT + line;
      }

      let removed = 0;
      if (line.startsWith(INDENT)) {
        removed = INDENT.length;
      } else if (line.startsWith('\t') || line.startsWith(' ')) {
        removed = 1;
      }

      if (index === 0) {
        firstLineDelta = -removed;
      }
      totalDelta -= removed;
      return line.slice(removed);
    });

    const updated = value.slice(0, lineStart) + transformed.join('\n') + value.slice(blockEnd);
    this.stem.set(updated);

    queueMicrotask(() => {
      const nextStart = Math.max(lineStart, start + firstLineDelta);
      const nextEnd = Math.max(nextStart, end + totalDelta);
      textarea.setSelectionRange(nextStart, nextEnd);
      this.syncActiveCodeBlock(textarea);
    });
  }

  private handleEnterAutoIndent(textarea: HTMLTextAreaElement): boolean {
    const value = this.stem();
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const lineStart = value.lastIndexOf('\n', Math.max(0, start - 1)) + 1;
    const currentLine = value.slice(lineStart, start);
    const match = /^([ \t]+)/.exec(currentLine);

    if (!match) {
      return false;
    }

    const leadingWhitespace = match[1];
    const insertion = `\n${leadingWhitespace}`;
    const updated = value.slice(0, start) + insertion + value.slice(end);
    this.stem.set(updated);

    queueMicrotask(() => {
      const nextPos = start + insertion.length;
      textarea.setSelectionRange(nextPos, nextPos);
      this.syncActiveCodeBlock(textarea);
    });
    return true;
  }

  private syncActiveCodeBlock(textarea: HTMLTextAreaElement): void {
    const match = this.findFencedCodeBlockAt(this.stem(), textarea.selectionStart);
    this.activeCodeBlock.set(match);
    if (match) {
      this.selectedLanguage.set(match.language);
    }
  }

  private findFencedCodeBlockAt(text: string, cursorPos: number): FencedBlockMatch | null {
    const lines = text.split('\n');
    let offset = 0;
    let currentOpen: FencedBlockMatch | null = null;

    for (const line of lines) {
      const lineStart = offset;
      const lineEnd = offset + line.length;
      const trimmed = line.trimStart();

      if (trimmed.startsWith('```')) {
        if (!currentOpen) {
          const langRaw = trimmed.slice(3).trim();
          currentOpen = {
            openLineStart: lineStart,
            openLineEnd: lineEnd,
            language: normalizeCodeLanguage(langRaw),
          };
        } else {
          if (cursorPos >= currentOpen.openLineStart && cursorPos <= lineEnd) {
            return currentOpen;
          }
          currentOpen = null;
        }
      }

      offset = lineEnd + 1;
    }

    if (currentOpen && cursorPos >= currentOpen.openLineStart) {
      return currentOpen;
    }

    return null;
  }

  private getLanguagePlaceholder(lang: CodeLanguageId): string {
    switch (lang) {
      case 'java':
        return 'public class Main {\n  public static void main(String[] args) {\n    System.out.println("Olá, AcademiaBank!");\n  }\n}';
      case 'python':
        return 'def calcular(n: int) -> int:\n  return sum(range(1, n + 1))';
      case 'typescript':
      case 'javascript':
        return 'function resolver(x: number): number {\n  return x * x;\n}';
      case 'sql':
        return 'SELECT id, nome\nFROM disciplinas\nWHERE ativa = TRUE;';
      case 'c':
      case 'cpp':
        return 'int main() {\n  return 0;\n}';
      case 'csharp':
        return 'public static int Somar(int a, int b) {\n  return a + b;\n}';
      case 'html':
        return '<section class="card">\n  <h2>Exemplo</h2>\n</section>';
      case 'css':
        return '.card {\n  display: flex;\n  gap: 8px;\n}';
      case 'bash':
        return '#!/usr/bin/env bash\necho "Executando verificação..."';
      case 'json':
        return '{\n  "status": "ok"\n}';
      default:
        return '// escreva seu código aqui';
    }
  }
}
