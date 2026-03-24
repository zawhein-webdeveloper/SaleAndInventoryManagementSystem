import { forwardRef, useImperativeHandle, useState, useEffect, useRef } from 'react';
import { FormInput, FormSelect, FormTextarea, ImageCropper, ImageCropperRef, BarcodeDisplay, QRCodeDisplay } from '@/components/common';
import { FieldGroup } from '@/components/ui/field';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import productService, { Product } from '@/lib/productService';
import categoryService from '@/lib/categoryService';
import brandService from '@/lib/brandService';
import unitService from '@/lib/unitService';
import { useTranslation } from '@/hooks/useTranslation';

export interface ProductFormRef {
    submit: () => Promise<boolean>;
    reset: () => void;
}

interface ProductFormProps {
    product?: Product | null;
    onSuccess?: () => void;
    onCancel?: () => void;
}

interface FormErrors {
    name?: Array<{ message: string }>;
    code?: Array<{ message: string }>;
    barcode?: Array<{ message: string }>;
    category_id?: Array<{ message: string }>;
    brand_id?: Array<{ message: string }>;
    unit_id?: Array<{ message: string }>;
    cost_price?: Array<{ message: string }>;
    sale_price?: Array<{ message: string }>;
    price_change_reason?: Array<{ message: string }>;
    alert_quantity?: Array<{ message: string }>;
    image?: Array<{ message: string }>;
    description?: Array<{ message: string }>;
    general?: Array<{ message: string }>;
}

const FIELD_TO_TAB: Record<string, string> = {
    name: 'basic', code: 'basic', category_id: 'basic', brand_id: 'basic', unit_id: 'basic',
    description: 'basic', image: 'basic', general: 'basic',
    cost_price: 'pricing', sale_price: 'pricing', price_change_reason: 'pricing', alert_quantity: 'pricing',
    barcode: 'codes',
};

const ERROR_FIELD_ORDER = ['name', 'code', 'category_id', 'unit_id', 'cost_price', 'sale_price', 'brand_id', 'barcode', 'price_change_reason', 'alert_quantity', 'description', 'image'];

export const ProductForm = forwardRef<ProductFormRef, ProductFormProps>(
    ({ product, onSuccess, onCancel }, ref) => {
        const { t } = useTranslation();
        const imageCropperRef = useRef<ImageCropperRef>(null);
        const [activeTab, setActiveTab] = useState('basic');

        // Refs for focusing fields on validation error
        const nameRef = useRef<HTMLInputElement>(null);
        const codeRef = useRef<HTMLInputElement>(null);
        const categoryRef = useRef<HTMLButtonElement>(null);
        const brandRef = useRef<HTMLButtonElement>(null);
        const unitRef = useRef<HTMLButtonElement>(null);
        const costPriceRef = useRef<HTMLInputElement>(null);
        const salePriceRef = useRef<HTMLInputElement>(null);
        const alertQuantityRef = useRef<HTMLInputElement>(null);
        const barcodeRef = useRef<HTMLInputElement>(null);
        const focusOnErrorAfterSubmitRef = useRef(false);

        const fieldRefsMap: Record<string, React.RefObject<HTMLInputElement | HTMLButtonElement | null>> = {
            name: nameRef, code: codeRef, category_id: categoryRef, brand_id: brandRef, unit_id: unitRef,
            cost_price: costPriceRef, sale_price: salePriceRef, alert_quantity: alertQuantityRef, barcode: barcodeRef,
        };

        const [formData, setFormData] = useState({
            name: '',
            code: '',
            barcode: '',
            category_id: '',
            brand_id: '',
            unit_id: '',
            cost_price: '',
            sale_price: '',
            price_change_reason: '',
            alert_quantity: '10',
            image: null as string | null,
            description: '',
        });
        const [errors, setErrors] = useState<FormErrors>({});
        const [isSubmitting, setIsSubmitting] = useState(false);
        
        // Options for selects
        const [categories, setCategories] = useState<Array<{ value: number; label: string }>>([]);
        const [brands, setBrands] = useState<Array<{ value: number; label: string }>>([]);
        const [units, setUnits] = useState<Array<{ value: number; label: string }>>([]);
        const [loadingOptions, setLoadingOptions] = useState(true);

        // Load options
        useEffect(() => {
            const loadOptions = async () => {
                try {
                    const [categoriesRes, brandsRes, unitsRes] = await Promise.all([
                        categoryService.all(),
                        brandService.all(),
                        unitService.all(),
                    ]);

                    if (categoriesRes.success && categoriesRes.data) {
                        setCategories(categoriesRes.data.map(cat => ({ value: cat.id, label: cat.name })));
                    }
                    if (brandsRes.success && brandsRes.data) {
                        setBrands(brandsRes.data.map(brand => ({ value: brand.id, label: brand.name })));
                    }
                    if (unitsRes.success && unitsRes.data) {
                        setUnits(unitsRes.data.map(unit => ({ value: unit.id, label: `${unit.name} (${unit.short_name})` })));
                    }
                } catch (error) {
                    console.error('Failed to load options:', error);
                } finally {
                    setLoadingOptions(false);
                }
            };
            loadOptions();
        }, []);

        useEffect(() => {
            if (product) {
                setFormData({
                    name: product.name || '',
                    code: product.code || '',
                    barcode: product.barcode || '',
                    category_id: product.category_id?.toString() || '',
                    brand_id: product.brand_id?.toString() || '',
                    unit_id: product.unit_id?.toString() || '',
                    cost_price: product.cost_price?.toString() || '',
                    sale_price: product.sale_price?.toString() || '',
                    price_change_reason: '',
                    alert_quantity: product.alert_quantity?.toString() || '10',
                    image: product.image || null,
                    description: product.description || '',
                });
            } else {
                setFormData({
                    name: '',
                    code: '',
                    barcode: '',
                    category_id: '',
                    brand_id: '',
                    unit_id: '',
                    cost_price: '',
                    sale_price: '',
                    price_change_reason: '',
                    alert_quantity: '10',
                    image: null,
                    description: '',
                });
                imageCropperRef.current?.reset();
            }
            setErrors({});
            setActiveTab('basic');
        }, [product]);

        // When validation errors occur after submit, switch to the tab with the first error and focus that input
        useEffect(() => {
            if (!focusOnErrorAfterSubmitRef.current) return;
            const errorKeys = Object.keys(errors).filter((k) => k !== 'general' && errors[k as keyof FormErrors]?.length);
            if (errorKeys.length === 0) return;

            focusOnErrorAfterSubmitRef.current = false;
            const firstErrorField = ERROR_FIELD_ORDER.find((f) => errorKeys.includes(f)) ?? errorKeys[0];
            const tab = FIELD_TO_TAB[firstErrorField] ?? 'basic';
            setActiveTab(tab);

            // Delay focus so tab content is mounted (Radix unmounts inactive tabs)
            const timer = setTimeout(() => {
                const fieldRef = fieldRefsMap[firstErrorField];
                if (fieldRef?.current) {
                    fieldRef.current.focus();
                } else {
                    const el = document.getElementById(firstErrorField);
                    if (el && typeof (el as HTMLInputElement).focus === 'function') {
                        (el as HTMLInputElement).focus();
                    }
                }
            }, 100);
            return () => clearTimeout(timer);
        }, [errors]);

        const handleInputChange = (field: string, value: string) => {
            setFormData((prev) => ({ ...prev, [field]: value }));
            if (errors[field as keyof FormErrors]) {
                setErrors((prev) => {
                    const newErrors = { ...prev };
                    delete newErrors[field as keyof FormErrors];
                    return newErrors;
                });
            }
        };

        const handleNameChange = (value: string) => {
            handleInputChange('name', value);
            if (!product) {
                const code = value
                    .toUpperCase()
                    .replace(/[^A-Z0-9]/g, '')
                    .substring(0, 20);
                handleInputChange('code', code);
                if (!formData.barcode) {
                    handleInputChange('barcode', code);
                }
            }
        };

        const handleCodeChange = (value: string) => {
            handleInputChange('code', value.toUpperCase());
            if (!formData.barcode || formData.barcode === product?.code) {
                handleInputChange('barcode', value.toUpperCase());
            }
        };

        const validateForm = (): boolean => {
            const newErrors: FormErrors = {};

            if (!formData.name.trim()) {
                newErrors.name = [{ message: t('validation.required', { field: t('products.name') }) }];
            }
            if (!formData.code.trim()) {
                newErrors.code = [{ message: t('validation.required', { field: t('products.code') }) }];
            }
            if (!formData.category_id) {
                newErrors.category_id = [{ message: t('validation.required', { field: t('products.category') }) }];
            }
            if (!formData.unit_id) {
                newErrors.unit_id = [{ message: t('validation.required', { field: t('products.unit') }) }];
            }
            if (!formData.cost_price || parseFloat(formData.cost_price) < 0) {
                newErrors.cost_price = [{ message: t('products.costPriceRequired') }];
            }
            if (!formData.sale_price || parseFloat(formData.sale_price) < 0) {
                newErrors.sale_price = [{ message: t('products.salePriceRequired') }];
            }

            setErrors(newErrors);
            return Object.keys(newErrors).length === 0;
        };

        const handleSubmit = async (): Promise<boolean> => {
            focusOnErrorAfterSubmitRef.current = true;
            if (!validateForm()) return false;

            setIsSubmitting(true);
            try {
                const data = {
                    name: formData.name.trim(),
                    code: formData.code.trim().toUpperCase(),
                    barcode: formData.barcode.trim() || undefined,
                    category_id: parseInt(formData.category_id),
                    brand_id: formData.brand_id ? parseInt(formData.brand_id) : undefined,
                    unit_id: parseInt(formData.unit_id),
                    cost_price: parseFloat(formData.cost_price),
                    sale_price: parseFloat(formData.sale_price),
                    alert_quantity: parseInt(formData.alert_quantity) || 10,
                    image: formData.image || undefined,
                    description: formData.description.trim() || undefined,
                };

                if (product) {
                    await productService.update(product.id, data);
                } else {
                    await productService.create(data);
                }

                onSuccess?.();
                return true;
            } catch (error: any) {
                if (error.errors) {
                    const formattedErrors: FormErrors = {};
                    Object.entries(error.errors).forEach(([key, messages]) => {
                        formattedErrors[key as keyof FormErrors] = (messages as string[]).map(
                            (msg) => ({ message: msg })
                        );
                    });
                    setErrors(formattedErrors);
                } else {
                    setErrors({
                        general: [{ message: error.message || 'Failed to save product' }],
                    });
                }
                return false;
            } finally {
                setIsSubmitting(false);
            }
        };

        const reset = () => {
            setFormData({
                name: '',
                code: '',
                barcode: '',
                category_id: '',
                brand_id: '',
                unit_id: '',
                cost_price: '',
                sale_price: '',
                price_change_reason: '',
                alert_quantity: '10',
                image: null,
                description: '',
            });
            setErrors({});
            setActiveTab('basic');
            imageCropperRef.current?.reset();
        };

        useImperativeHandle(ref, () => ({
            submit: handleSubmit,
            reset,
        }));

        return (
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="basic">{t('products.basicInfo')}</TabsTrigger>
                    <TabsTrigger value="pricing">{t('products.pricing')}</TabsTrigger>
                    <TabsTrigger value="codes">{t('products.codes')}</TabsTrigger>
                </TabsList>

                <TabsContent value="basic" className="space-y-4 mt-4">
                    <FieldGroup className="space-y-4">
                        {errors.general && (
                            <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
                                {errors.general[0]?.message}
                            </div>
                        )}

                        <FormInput
                            ref={nameRef}
                            id="name"
                            label={t('products.name')}
                            placeholder={t('products.namePlaceholder', 'Enter product name')}
                            value={formData.name}
                            onChange={(e) => handleNameChange(e.target.value)}
                            error={errors.name}
                            required
                            disabled={isSubmitting}
                        />

                        <FormInput
                            ref={codeRef}
                            id="code"
                            label={t('products.code')}
                            placeholder={t('products.codePlaceholder', 'Enter product code')}
                            value={formData.code}
                            onChange={(e) => handleCodeChange(e.target.value)}
                            error={errors.code}
                            required
                            disabled={isSubmitting}
                            helper={t('products.codeHelper', 'Unique identifier for this product')}
                        />

                        <FormSelect
                            ref={categoryRef}
                            label={t('products.category')}
                            options={categories}
                            value={formData.category_id}
                            onValueChange={(value) => handleInputChange('category_id', value)}
                            error={errors.category_id}
                            required
                            disabled={isSubmitting || loadingOptions}
                            placeholder={t('products.selectCategory', 'Select category')}
                        />

                        <FormSelect
                            ref={brandRef}
                            label={t('products.brand')}
                            options={brands}
                            value={formData.brand_id}
                            onValueChange={(value) => handleInputChange('brand_id', value)}
                            error={errors.brand_id}
                            disabled={isSubmitting || loadingOptions}
                            placeholder={t('products.selectBrand', 'Select brand (optional)')}
                        />

                        <FormSelect
                            ref={unitRef}
                            label={t('products.unit')}
                            options={units}
                            value={formData.unit_id}
                            onValueChange={(value) => handleInputChange('unit_id', value)}
                            error={errors.unit_id}
                            required
                            disabled={isSubmitting || loadingOptions}
                            placeholder={t('products.selectUnit', 'Select unit')}
                        />

                        <FormTextarea
                            id="description"
                            label={t('products.description')}
                            placeholder={t('products.descriptionPlaceholder', 'Enter product description (optional)')}
                            value={formData.description}
                            onChange={(e) => handleInputChange('description', e.target.value)}
                            error={errors.description}
                            disabled={isSubmitting}
                            rows={4}
                        />

                        <ImageCropper
                            ref={imageCropperRef}
                            label={t('products.image')}
                            value={formData.image}
                            onChange={(base64) => setFormData(prev => ({ ...prev, image: base64 }))}
                            error={errors.image}
                            aspectRatio={1}
                            outputWidth={400}
                            outputHeight={400}
                            maxFileSize={5}
                            helper={t('products.imageHelper', 'Square image, max 5MB')}
                        />
                    </FieldGroup>
                </TabsContent>

                <TabsContent value="pricing" className="space-y-4 mt-4">
                    <FieldGroup className="space-y-4">
                        <FormInput
                            ref={costPriceRef}
                            id="cost_price"
                            label={t('products.costPrice')}
                            type="number"
                            step="0.01"
                            min="0"
                            placeholder={t('products.costPricePlaceholder', 'Enter cost price')}
                            value={formData.cost_price}
                            onChange={(e) => handleInputChange('cost_price', e.target.value)}
                            error={errors.cost_price}
                            required
                            disabled={isSubmitting}
                        />

                        <FormInput
                            ref={salePriceRef}
                            id="sale_price"
                            label={t('products.salePrice')}
                            type="number"
                            step="0.01"
                            min="0"
                            placeholder={t('products.salePricePlaceholder', 'Enter sale price')}
                            value={formData.sale_price}
                            onChange={(e) => handleInputChange('sale_price', e.target.value)}
                            error={errors.sale_price}
                            required
                            disabled={isSubmitting}
                        />

                        {/* Show price change reason only when editing and prices have changed */}
                        {product && (
                            (formData.cost_price !== product.cost_price?.toString() || 
                             formData.sale_price !== product.sale_price?.toString()) && (
                                <FormTextarea
                                    id="price_change_reason"
                                    label={t('products.priceChangeReason', 'Price Change Reason')}
                                    placeholder={t('products.priceChangeReasonPlaceholder', 'Enter reason for price change (optional)')}
                                    value={formData.price_change_reason}
                                    onChange={(e) => handleInputChange('price_change_reason', e.target.value)}
                                    error={errors.price_change_reason}
                                    disabled={isSubmitting}
                                    rows={3}
                                    helper={t('products.priceChangeReasonHelper', 'Optional: Explain why the price is being changed')}
                                />
                            )
                        )}

                        <FormInput
                            ref={alertQuantityRef}
                            id="alert_quantity"
                            label={t('products.alertQuantity')}
                            type="number"
                            min="0"
                            placeholder={t('products.alertQuantityPlaceholder', 'Enter alert quantity')}
                            value={formData.alert_quantity}
                            onChange={(e) => handleInputChange('alert_quantity', e.target.value)}
                            error={errors.alert_quantity}
                            disabled={isSubmitting}
                            helper={t('products.alertQuantityHelper', 'Alert when stock falls below this quantity')}
                        />
                    </FieldGroup>
                </TabsContent>

                <TabsContent value="codes" className="space-y-4 mt-4">
                    <FieldGroup className="space-y-4">
                        <FormInput
                            ref={barcodeRef}
                            id="barcode"
                            label={t('products.barcode')}
                            placeholder={t('products.barcodePlaceholder', 'Enter barcode (auto-generated from code)')}
                            value={formData.barcode}
                            onChange={(e) => handleInputChange('barcode', e.target.value.toUpperCase())}
                            error={errors.barcode}
                            disabled={isSubmitting}
                            helper={t('products.barcodeHelper', 'Leave empty to auto-generate from code')}
                        />

                        {formData.barcode && (
                            <div className="space-y-4">
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="text-sm">{t('products.barcodePreview')}</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <BarcodeDisplay value={formData.barcode} />
                                    </CardContent>
                                </Card>

                                <Card>
                                    <CardHeader>
                                        <CardTitle className="text-sm">{t('products.qrCodePreview')}</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <QRCodeDisplay value={formData.barcode} size={200} />
                                    </CardContent>
                                </Card>
                            </div>
                        )}
                    </FieldGroup>
                </TabsContent>
            </Tabs>
        );
    }
);

ProductForm.displayName = 'ProductForm';

