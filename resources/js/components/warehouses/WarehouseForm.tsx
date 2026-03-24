import { useState, useEffect, forwardRef, useImperativeHandle, useCallback } from "react"
import { FormInput, FormTextarea } from "@/components/common"
import warehouseService, { Warehouse } from "@/lib/warehouseService"
import { useTranslation } from "@/hooks/useTranslation"

interface WarehouseFormProps {
  warehouse?: Warehouse | null
  onSuccess: () => void
  onCancel: () => void
}

export interface WarehouseFormRef {
  submit: () => Promise<void>
  isSubmitting: boolean
}

export const WarehouseForm = forwardRef<WarehouseFormRef, WarehouseFormProps>(
  ({ warehouse, onSuccess, onCancel }, ref) => {
  const { t } = useTranslation()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errors, setErrors] = useState<Record<string, string[]>>({})
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    address: "",
  })

  useEffect(() => {
    if (warehouse) {
      setFormData({
        name: warehouse.name || "",
        phone: warehouse.phone || "",
        address: warehouse.address || "",
      })
    } else {
      setFormData({
        name: "",
        phone: "",
        address: "",
      })
    }
    setErrors({})
  }, [warehouse])

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    // Clear error for this field
    if (errors[field]) {
      setErrors((prev) => {
        const newErrors = { ...prev }
        delete newErrors[field]
        return newErrors
      })
    }
  }

  const handleSubmit = useCallback(async () => {
    setIsSubmitting(true)
    setErrors({})

    try {
      let response
      if (warehouse) {
        response = await warehouseService.update(warehouse.id, formData)
      } else {
        response = await warehouseService.create(formData)
      }

      if (response.success) {
        onSuccess()
      } else {
        if (response.errors) {
          setErrors(response.errors)
        } else {
          setErrors({
            general: [response.message || t("warehouses.operationFailed")],
          })
        }
      }
    } catch (error: any) {
      console.error("Form submission error:", error)
      if (error.errors) {
        setErrors(error.errors)
      } else {
        setErrors({
          general: [error.message || t("warehouses.unexpectedError")],
        })
      }
    } finally {
      setIsSubmitting(false)
    }
  }, [warehouse, formData, onSuccess, t])

  useImperativeHandle(ref, () => ({
    submit: handleSubmit,
    isSubmitting,
  }), [handleSubmit, isSubmitting])

  return (
    <div className="space-y-4">
      {/* General Error */}
      {errors.general && (
        <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          {errors.general[0]}
        </div>
      )}

      {/* Name */}
      <FormInput
        label={t("warehouses.nameLabel")}
        placeholder={t("warehouses.namePlaceholder")}
        value={formData.name}
        onChange={(e) => handleInputChange("name", e.target.value)}
        error={errors.name?.map((msg) => ({ message: msg }))}
        required
        disabled={isSubmitting}
        autoFocus
      />

      {/* Phone */}
      <FormInput
        label={t("warehouses.phoneLabel")}
        type="tel"
        placeholder={t("warehouses.phonePlaceholder")}
        value={formData.phone}
        onChange={(e) => handleInputChange("phone", e.target.value)}
        error={errors.phone?.map((msg) => ({ message: msg }))}
        disabled={isSubmitting}
        helper={t("warehouses.phoneHelper")}
      />

      {/* Address */}
      <FormTextarea
        label={t("warehouses.address")}
        placeholder={t("warehouses.addressPlaceholder")}
        value={formData.address}
        onChange={(e) => handleInputChange("address", e.target.value)}
        error={errors.address?.map((msg) => ({ message: msg }))}
        disabled={isSubmitting}
        autoResize
        minRows={3}
        maxRows={6}
        helper={t("warehouses.addressHelper")}
      />

    </div>
  )
})

WarehouseForm.displayName = 'WarehouseForm'

