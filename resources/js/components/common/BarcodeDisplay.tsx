import { useEffect, useRef } from 'react';
import JsBarcode from 'jsbarcode';

interface BarcodeDisplayProps {
    value: string;
    format?: 'CODE128' | 'CODE39' | 'EAN13' | 'EAN8' | 'UPC' | 'ITF14' | 'MSI' | 'pharmacode' | 'codabar';
    width?: number;
    height?: number;
    displayValue?: boolean;
    className?: string;
}

export function BarcodeDisplay({
    value,
    format = 'CODE128',
    width = 2,
    height = 100,
    displayValue = true,
    className = '',
}: BarcodeDisplayProps) {
    const barcodeRef = useRef<SVGSVGElement>(null);

    useEffect(() => {
        if (barcodeRef.current && value) {
            try {
                JsBarcode(barcodeRef.current, value, {
                    format,
                    width,
                    height,
                    displayValue,
                    margin: 10,
                });
            } catch (error) {
                console.error('Barcode generation error:', error);
            }
        }
    }, [value, format, width, height, displayValue]);

    if (!value) {
        return (
            <div className={`flex items-center justify-center ${className}`}>
                <span className="text-xs text-muted-foreground">No barcode</span>
            </div>
        );
    }

    return (
        <div className={`flex items-center justify-center ${className}`}>
            <svg ref={barcodeRef} className="max-w-full h-auto" />
        </div>
    );
}

