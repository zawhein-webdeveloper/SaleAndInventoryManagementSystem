import { QRCodeSVG } from 'qrcode.react';

interface QRCodeDisplayProps {
    value: string;
    size?: number;
    level?: 'L' | 'M' | 'Q' | 'H';
    className?: string;
}

export function QRCodeDisplay({
    value,
    size = 128,
    level = 'M',
    className = '',
}: QRCodeDisplayProps) {
    if (!value) {
        return (
            <div className={`flex items-center justify-center ${className}`}>
                <span className="text-xs text-muted-foreground">No QR code</span>
            </div>
        );
    }

    return (
        <div className={`flex items-center justify-center ${className}`}>
            <QRCodeSVG
                value={value}
                size={size}
                level={level}
                includeMargin={true}
            />
        </div>
    );
}

