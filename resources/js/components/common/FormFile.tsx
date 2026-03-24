import { forwardRef, useState, useCallback, useRef } from "react"
import { X, Upload, FileIcon } from "lucide-react"
import { Field, FieldLabel, FieldContent, FieldError } from "@/components/ui/field"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

interface FormFileProps extends Omit<React.ComponentProps<"input">, "type"> {
  label?: string
  error?: Array<{ message?: string } | undefined>
  helper?: string
  required?: boolean
  containerClassName?: string
  multiple?: boolean
  accept?: string
  maxSize?: number // in bytes
  showPreview?: boolean
}

interface FilePreview {
  file: File
  preview?: string
}

const FormFile = forwardRef<HTMLInputElement, FormFileProps>(
  (
    {
      label,
      error,
      helper,
      required,
      containerClassName,
      className,
      id,
      multiple = false,
      accept,
      maxSize,
      showPreview = true,
      onChange,
      ...props
    },
    ref
  ) => {
    const fileId = id || `file-${Math.random().toString(36).slice(2, 9)}`
    const [files, setFiles] = useState<FilePreview[]>([])
    const [isDragging, setIsDragging] = useState(false)
    const fileInputRef = useRef<HTMLInputElement>(null)

    const processFiles = useCallback(
      (fileList: FileList) => {
        const newFiles: FilePreview[] = []

        Array.from(fileList).forEach((file) => {
          if (maxSize && file.size > maxSize) {
            console.warn(
              `File ${file.name} exceeds maximum size of ${maxSize} bytes`
            )
            return
          }

          const preview: FilePreview = { file }

          // Create preview for images
          if (showPreview && file.type.startsWith("image/")) {
            const reader = new FileReader()
            reader.onloadend = () => {
              preview.preview = reader.result as string
            }
            reader.readAsDataURL(file)
          }

          newFiles.push(preview)
        })

        if (multiple) {
          setFiles((prev) => [...prev, ...newFiles])
        } else {
          setFiles(newFiles.slice(0, 1))
        }

        // Create a DataTransfer to set the input value
        if (fileInputRef.current) {
          const dataTransfer = new DataTransfer()
          if (multiple) {
            files.forEach((f) => dataTransfer.items.add(f.file))
          }
          newFiles.forEach((f) => dataTransfer.items.add(f.file))
          fileInputRef.current.files = dataTransfer.files

          // Trigger onChange
          if (onChange) {
            onChange({
              target: fileInputRef.current,
            } as React.ChangeEvent<HTMLInputElement>)
          }
        }
      },
      [multiple, maxSize, showPreview, onChange, files]
    )

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files) {
        processFiles(e.target.files)
      }
      if (onChange) {
        onChange(e)
      }
    }

    const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault()
      e.stopPropagation()
      setIsDragging(true)
    }

    const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault()
      e.stopPropagation()
      setIsDragging(false)
    }

    const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault()
      e.stopPropagation()
      setIsDragging(false)

      if (e.dataTransfer.files) {
        processFiles(e.dataTransfer.files)
      }
    }

    const removeFile = (index: number) => {
      const newFiles = files.filter((_, i) => i !== index)
      setFiles(newFiles)

      if (fileInputRef.current) {
        const dataTransfer = new DataTransfer()
        newFiles.forEach((f) => dataTransfer.items.add(f.file))
        fileInputRef.current.files = dataTransfer.files

        if (onChange) {
          onChange({
            target: fileInputRef.current,
          } as React.ChangeEvent<HTMLInputElement>)
        }
      }
    }

    const handleClick = () => {
      fileInputRef.current?.click()
    }

    const formatFileSize = (bytes: number) => {
      if (bytes === 0) return "0 Bytes"
      const k = 1024
      const sizes = ["Bytes", "KB", "MB", "GB"]
      const i = Math.floor(Math.log(bytes) / Math.log(k))
      return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i]
    }

    return (
      <Field className={containerClassName}>
        {label && (
          <FieldLabel htmlFor={fileId}>
            {label}
            {required && <span className="text-destructive">*</span>}
          </FieldLabel>
        )}
        <FieldContent>
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={cn(
              "relative rounded-md border-2 border-dashed transition-colors",
              isDragging
                ? "border-primary bg-primary/5"
                : "border-border hover:border-primary/50"
            )}
          >
            <input
              ref={(node) => {
                fileInputRef.current = node
                if (typeof ref === "function") {
                  ref(node)
                } else if (ref) {
                  ref.current = node
                }
              }}
              type="file"
              id={fileId}
              multiple={multiple}
              accept={accept}
              onChange={handleInputChange}
              className="hidden"
              aria-invalid={!!error?.length}
              {...props}
            />

            <button
              type="button"
              onClick={handleClick}
              className="block w-full p-6 text-center hover:bg-accent/30 transition-colors cursor-pointer"
            >
              <Upload className="mx-auto mb-2 size-8 text-muted-foreground" />
              <p className="font-medium">
                Drag and drop files here or click to browse
              </p>
              <p className="text-muted-foreground text-sm">
                {multiple ? "Multiple files allowed" : "Single file only"}
                {maxSize && ` • Max size: ${formatFileSize(maxSize)}`}
              </p>
            </button>
          </div>

          {/* File Preview */}
          {files.length > 0 && (
            <div className="mt-4 space-y-2">
              {files.map((filePreview, index) => (
                <div key={index} className="flex items-start gap-3 rounded-md border p-3">
                  {filePreview.preview ? (
                    <img
                      src={filePreview.preview}
                      alt={filePreview.file.name}
                      className="size-12 rounded object-cover"
                    />
                  ) : (
                    <FileIcon className="size-12 text-muted-foreground" />
                  )}

                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">
                      {filePreview.file.name}
                    </p>
                    <p className="text-muted-foreground text-xs">
                      {formatFileSize(filePreview.file.size)}
                    </p>
                  </div>

                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => removeFile(index)}
                  >
                    <X className="size-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}

          {helper && !error?.length && !files.length && (
            <p className="text-muted-foreground text-xs">{helper}</p>
          )}
          {error?.length ? <FieldError errors={error} /> : null}
        </FieldContent>
      </Field>
    )
  }
)

FormFile.displayName = "FormFile"

export { FormFile }


