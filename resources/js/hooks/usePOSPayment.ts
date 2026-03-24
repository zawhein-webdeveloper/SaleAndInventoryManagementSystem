import { useState, useCallback } from 'react';

export type DiscountType = 'amount' | 'percent';

export interface UsePOSPaymentReturn {
    discountType: DiscountType;
    discountValue: number;
    voucherCode: string;
    voucherDiscount: number;
    paidAmount: number;
    paymentMethod: number;
    setDiscountType: (v: DiscountType) => void;
    setDiscountValue: (v: number) => void;
    setVoucherCode: (v: string) => void;
    setVoucherDiscount: (v: number) => void;
    setPaidAmount: (v: number) => void;
    setPaymentMethod: (v: number) => void;
    resetPayment: () => void;
}

const initialPayment = {
    discountType: 'amount' as DiscountType,
    discountValue: 0,
    voucherCode: '',
    voucherDiscount: 0,
    paidAmount: 0,
    paymentMethod: 1,
};

export function usePOSPayment(): UsePOSPaymentReturn {
    const [discountType, setDiscountType] = useState<DiscountType>(initialPayment.discountType);
    const [discountValue, setDiscountValue] = useState(initialPayment.discountValue);
    const [voucherCode, setVoucherCode] = useState(initialPayment.voucherCode);
    const [voucherDiscount, setVoucherDiscount] = useState(initialPayment.voucherDiscount);
    const [paidAmount, setPaidAmount] = useState(initialPayment.paidAmount);
    const [paymentMethod, setPaymentMethod] = useState(initialPayment.paymentMethod);

    const resetPayment = useCallback(() => {
        setDiscountType(initialPayment.discountType);
        setDiscountValue(initialPayment.discountValue);
        setVoucherCode(initialPayment.voucherCode);
        setVoucherDiscount(initialPayment.voucherDiscount);
        setPaidAmount(initialPayment.paidAmount);
        setPaymentMethod(initialPayment.paymentMethod);
    }, []);

    return {
        discountType,
        discountValue,
        voucherCode,
        voucherDiscount,
        paidAmount,
        paymentMethod,
        setDiscountType,
        setDiscountValue,
        setVoucherCode,
        setVoucherDiscount,
        setPaidAmount,
        setPaymentMethod,
        resetPayment,
    };
}
