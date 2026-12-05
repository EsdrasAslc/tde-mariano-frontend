import { isPlatformBrowser } from '@angular/common';
import {
  Component,
  ElementRef,
  inject,
  input,
  OnInit,
  output,
  PLATFORM_ID,
  signal,
  viewChild,
} from '@angular/core';

const MAX_FILE_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB
const CROP_VIEWPORT_SIZE = 240;
const EXPORT_SIZE = 400;

@Component({
  selector: 'app-photo-editor-modal',
  host: {
    '(document:keydown.escape)': 'closeModal.emit()',
  },
  templateUrl: './photo-editor-modal.html',
  styleUrl: './photo-editor-modal.css',
})
export class PhotoEditorModal implements OnInit {
  private readonly platformId = inject(PLATFORM_ID);

  readonly currentAvatarUrl = input.required<string>();
  readonly closeModal = output<void>();
  readonly savePhoto = output<string>();
  readonly removePhoto = output<void>();

  private readonly fileInputRef = viewChild<ElementRef<HTMLInputElement>>('fileInput');
  private readonly previewImgRef = viewChild<ElementRef<HTMLImageElement>>('previewImg');

  protected readonly imageSource = signal('');
  protected readonly zoom = signal(1);
  protected readonly rotation = signal(0);
  protected readonly offsetX = signal(0);
  protected readonly offsetY = signal(0);
  protected readonly isDraggingFile = signal(false);
  protected readonly isPanning = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  private panStartX = 0;
  private panStartY = 0;
  private panOriginX = 0;
  private panOriginY = 0;

  ngOnInit(): void {
    this.imageSource.set(this.currentAvatarUrl());
  }

  protected get imageTransform(): string {
    return `translate(${this.offsetX()}px, ${this.offsetY()}px) scale(${this.zoom()}) rotate(${this.rotation()}deg)`;
  }

  protected openFilePicker(): void {
    this.fileInputRef()?.nativeElement.click();
  }

  protected onFileSelected(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLInputElement && target.files?.[0]) {
      this.loadFile(target.files[0]);
      target.value = '';
    }
  }

  protected onFileDragOver(event: DragEvent): void {
    event.preventDefault();
    this.isDraggingFile.set(true);
  }

  protected onFileDragLeave(event: DragEvent): void {
    event.preventDefault();
    this.isDraggingFile.set(false);
  }

  protected onFileDrop(event: DragEvent): void {
    event.preventDefault();
    this.isDraggingFile.set(false);
    const file = event.dataTransfer?.files?.[0];
    if (file) {
      this.loadFile(file);
    }
  }

  protected onZoomInput(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLInputElement) {
      this.zoom.set(Number(target.value));
    }
  }

  protected stepZoom(delta: number): void {
    const next = Math.min(3, Math.max(1, Number((this.zoom() + delta).toFixed(2))));
    this.zoom.set(next);
  }

  protected rotateBy(degrees: number): void {
    this.rotation.update((deg) => (deg + degrees + 360) % 360);
  }

  protected resetAdjustments(): void {
    this.zoom.set(1);
    this.rotation.set(0);
    this.offsetX.set(0);
    this.offsetY.set(0);
  }

  protected onPointerDown(event: PointerEvent): void {
    event.preventDefault();
    const target = event.currentTarget;
    if (target instanceof HTMLElement) {
      target.setPointerCapture(event.pointerId);
    }
    this.isPanning.set(true);
    this.panStartX = event.clientX;
    this.panStartY = event.clientY;
    this.panOriginX = this.offsetX();
    this.panOriginY = this.offsetY();
  }

  protected onPointerMove(event: PointerEvent): void {
    if (!this.isPanning()) {
      return;
    }
    const maxOffset = CROP_VIEWPORT_SIZE * 0.65 * this.zoom();
    const nextX = Math.max(-maxOffset, Math.min(maxOffset, this.panOriginX + (event.clientX - this.panStartX)));
    const nextY = Math.max(-maxOffset, Math.min(maxOffset, this.panOriginY + (event.clientY - this.panStartY)));
    this.offsetX.set(Math.round(nextX));
    this.offsetY.set(Math.round(nextY));
  }

  protected onPointerUp(event: PointerEvent): void {
    if (!this.isPanning()) {
      return;
    }
    const target = event.currentTarget;
    if (target instanceof HTMLElement && target.hasPointerCapture(event.pointerId)) {
      target.releasePointerCapture(event.pointerId);
    }
    this.isPanning.set(false);
  }

  protected onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.closeModal.emit();
    }
  }

  protected onConfirmSave(): void {
    if (!isPlatformBrowser(this.platformId)) {
      this.savePhoto.emit(this.imageSource());
      return;
    }

    const imgEl = this.previewImgRef()?.nativeElement;
    if (!imgEl || !imgEl.complete || imgEl.naturalWidth === 0) {
      this.savePhoto.emit(this.imageSource());
      return;
    }

    try {
      const canvas = document.createElement('canvas');
      canvas.width = EXPORT_SIZE;
      canvas.height = EXPORT_SIZE;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        this.savePhoto.emit(this.imageSource());
        return;
      }

      // Circular clip matching the crop frame
      ctx.beginPath();
      ctx.arc(EXPORT_SIZE / 2, EXPORT_SIZE / 2, EXPORT_SIZE / 2, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();

      // Object-fit: cover base dimensions inside EXPORT_SIZE
      const imgAspect = imgEl.naturalWidth / imgEl.naturalHeight;
      let drawWidth = EXPORT_SIZE;
      let drawHeight = EXPORT_SIZE;
      if (imgAspect > 1) {
        drawHeight = EXPORT_SIZE;
        drawWidth = EXPORT_SIZE * imgAspect;
      } else {
        drawWidth = EXPORT_SIZE;
        drawHeight = EXPORT_SIZE / imgAspect;
      }

      const ratio = EXPORT_SIZE / CROP_VIEWPORT_SIZE;
      ctx.translate(
        EXPORT_SIZE / 2 + this.offsetX() * ratio,
        EXPORT_SIZE / 2 + this.offsetY() * ratio,
      );
      ctx.scale(this.zoom(), this.zoom());
      ctx.rotate((this.rotation() * Math.PI) / 180);
      ctx.drawImage(imgEl, -drawWidth / 2, -drawHeight / 2, drawWidth, drawHeight);

      this.savePhoto.emit(canvas.toDataURL('image/png'));
    } catch {
      this.savePhoto.emit(this.imageSource());
    }
  }

  private loadFile(file: File): void {
    this.errorMessage.set(null);

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      this.errorMessage.set('Formato não suportado. Envie uma imagem JPG, PNG ou WebP.');
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      this.errorMessage.set('A imagem excede o limite de 2 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        this.imageSource.set(reader.result);
        this.resetAdjustments();
      }
    };
    reader.readAsDataURL(file);
  }
}
