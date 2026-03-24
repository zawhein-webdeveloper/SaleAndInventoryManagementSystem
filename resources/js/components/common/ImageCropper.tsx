import { forwardRef, useImperativeHandle, useState, useRef, useCallback, useEffect } from 'react';
import ReactCrop, { Crop, PixelCrop, centerCrop, makeAspectCrop } from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Field, FieldLabel, FieldContent, FieldError } from '@/components/ui/field';
import { Upload, X, Image as ImageIcon, Crop as CropIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface ImageCropperRef {
    getImage: () => string | null;
    reset: () => void;
}

interface ImageCropperProps {
    label?: string;
    error?: Array<{ message?: string } | undefined>;
    helper?: string;
    required?: boolean;
    containerClassName?: string;
    value?: string | null;
    onChange?: (base64: string | null) => void;
    aspectRatio?: number;
    outputWidth?: number;
    outputHeight?: number;
    maxFileSize?: number; // in MB
    accept?: string;
}

function centerAspectCrop(mediaWidth: number, mediaHeight: number, aspect: number): Crop {
    return centerCrop(
        makeAspectCrop(
            {
                unit: '%',
                width: 90,
            },
            aspect,
            mediaWidth,
            mediaHeight
        ),
        mediaWidth,
        mediaHeight
    );
}

const ImageCropper = forwardRef<ImageCropperRef, ImageCropperProps>(
    (
        {
            label,
            error,
            helper,
            required,
            containerClassName,
            value,
            onChange,
            aspectRatio = 1,
            outputWidth = 400,
            outputHeight = 400,
            maxFileSize = 5, // 5MB default
            accept = 'image/*',
        },
        ref
    ) => {
        const [imageSrc, setImageSrc] = useState<string | null>(null);
        const [croppedImage, setCroppedImage] = useState<string | null>(value || null);
        const [crop, setCrop] = useState<Crop>();
        const [completedCrop, setCompletedCrop] = useState<PixelCrop>();
        const [isDialogOpen, setIsDialogOpen] = useState(false);
        const [isDragging, setIsDragging] = useState(false);
        const [fileError, setFileError] = useState<string | null>(null);

        const imgRef = useRef<HTMLImageElement>(null);
        const fileInputRef = useRef<HTMLInputElement>(null);

        const onSelectFile = (e: React.ChangeEvent<HTMLInputElement>) => {
            if (e.target.files && e.target.files.length > 0) {
                processFile(e.target.files[0]);
            }
        };

        const processFile = (file: File) => {
            setFileError(null);

            // Check file type
            if (!file.type.startsWith('image/')) {
                setFileError('Please select an image file');
                return;
            }

            // Check file size
            if (file.size > maxFileSize * 1024 * 1024) {
                setFileError(`File size must be less than ${maxFileSize}MB`);
                return;
            }

            const reader = new FileReader();
            reader.addEventListener('load', () => {
                setImageSrc(reader.result?.toString() || null);
                setIsDialogOpen(true);
            });
            reader.readAsDataURL(file);
        };

        const onImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
            const { width, height } = e.currentTarget;
            setCrop(centerAspectCrop(width, height, aspectRatio));
        };

        const getCroppedImg = useCallback(async (): Promise<string | null> => {
            if (!imgRef.current || !completedCrop) return null;

            const image = imgRef.current;
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');

            if (!ctx) return null;

            const scaleX = image.naturalWidth / image.width;
            const scaleY = image.naturalHeight / image.height;

            canvas.width = outputWidth;
            canvas.height = outputHeight;

            ctx.imageSmoothingQuality = 'high';

            const cropX = completedCrop.x * scaleX;
            const cropY = completedCrop.y * scaleY;
            const cropWidth = completedCrop.width * scaleX;
            const cropHeight = completedCrop.height * scaleY;

            ctx.drawImage(
                image,
                cropX,
                cropY,
                cropWidth,
                cropHeight,
                0,
                0,
                outputWidth,
                outputHeight
            );

            return canvas.toDataURL('image/jpeg', 0.9);
        }, [completedCrop, outputWidth, outputHeight]);

        const handleCropComplete = async () => {
            const croppedImageData = await getCroppedImg();
            if (croppedImageData) {
                setCroppedImage(croppedImageData);
                onChange?.(croppedImageData);
            }
            setIsDialogOpen(false);
            setImageSrc(null);
        };

        const handleRemove = () => {
            setCroppedImage(null);
            onChange?.(null);
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        };

        const handleDragOver = (e: React.DragEvent) => {
            e.preventDefault();
            setIsDragging(true);
        };

        const handleDragLeave = (e: React.DragEvent) => {
            e.preventDefault();
            setIsDragging(false);
        };

        const handleDrop = (e: React.DragEvent) => {
            e.preventDefault();
            setIsDragging(false);
            if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                processFile(e.dataTransfer.files[0]);
            }
        };

        const reset = () => {
            setCroppedImage(null);
            setImageSrc(null);
            setCrop(undefined);
            setCompletedCrop(undefined);
            setFileError(null);
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        };

        // Sync value prop with croppedImage state
        useEffect(() => {
            setCroppedImage(value || null);
        }, [value]);

        useImperativeHandle(ref, () => ({
            getImage: () => croppedImage,
            reset,
        }));

        return (
            <Field className={containerClassName}>
                {label && (
                    <FieldLabel>
                        {label}
                        {required && <span className="text-destructive ml-1">*</span>}
                    </FieldLabel>
                )}
                <FieldContent>
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept={accept}
                        onChange={onSelectFile}
                        className="hidden"
                    />

                    {croppedImage ? (
                        <div className="relative inline-block">
                            <img
                                src={croppedImage}
                                alt="Cropped preview"
                                className="h-32 w-32 rounded-lg border object-cover"
                            />
                            <div className="absolute -right-2 -top-2 flex gap-1">
                                <Button
                                    type="button"
                                    variant="secondary"
                                    size="icon-sm"
                                    onClick={() => fileInputRef.current?.click()}
                                    title="Change image"
                                >
                                    <CropIcon className="size-3" />
                                </Button>
                                <Button
                                    type="button"
                                    variant="destructive"
                                    size="icon-sm"
                                    onClick={handleRemove}
                                    title="Remove image"
                                >
                                    <X className="size-3" />
                                </Button>
                            </div>
                        </div>
                    ) : (
                        <div
                            onDragOver={handleDragOver}
                            onDragLeave={handleDragLeave}
                            onDrop={handleDrop}
                            onClick={() => fileInputRef.current?.click()}
                            className={cn(
                                'flex h-32 w-32 cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed transition-colors',
                                isDragging
                                    ? 'border-primary bg-primary/5'
                                    : 'border-muted-foreground/25 hover:border-primary/50 hover:bg-accent/30'
                            )}
                        >
                            <ImageIcon className="mb-2 size-8 text-muted-foreground" />
                            <span className="text-xs text-muted-foreground text-center px-2">
                                Click or drag to upload
                            </span>
                        </div>
                    )}

                    {fileError && (
                        <p className="mt-1 text-sm text-destructive">{fileError}</p>
                    )}

                    {helper && !error?.length && !fileError && (
                        <p className="text-muted-foreground text-xs mt-1">
                            {helper}
                        </p>
                    )}

                    {error?.length ? <FieldError errors={error} /> : null}
                </FieldContent>

                {/* Crop Dialog */}
                <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                    <DialogContent className="max-w-2xl">
                        <DialogHeader>
                            <DialogTitle>Crop Image</DialogTitle>
                        </DialogHeader>

                        <div className="flex items-center justify-center py-4">
                            {imageSrc && (
                                <ReactCrop
                                    crop={crop}
                                    onChange={(_, percentCrop) => setCrop(percentCrop)}
                                    onComplete={(c) => setCompletedCrop(c)}
                                    aspect={aspectRatio}
                                    className="max-h-[60vh]"
                                >
                                    <img
                                        ref={imgRef}
                                        src={imageSrc}
                                        alt="Crop preview"
                                        onLoad={onImageLoad}
                                        className="max-h-[60vh] object-contain"
                                    />
                                </ReactCrop>
                            )}
                        </div>

                        <p className="text-center text-sm text-muted-foreground">
                            Drag to adjust crop area • Output: {outputWidth}x{outputHeight}px
                        </p>

                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => {
                                    setIsDialogOpen(false);
                                    setImageSrc(null);
                                }}
                            >
                                Cancel
                            </Button>
                            <Button type="button" onClick={handleCropComplete}>
                                <CropIcon className="mr-2 size-4" />
                                Apply Crop
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </Field>
        );
    }
);

ImageCropper.displayName = 'ImageCropper';

export { ImageCropper };

