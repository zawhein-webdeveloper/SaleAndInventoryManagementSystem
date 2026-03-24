import api from './axios';
import { Product } from './productService';

export interface DiscountCampaign {
    id: number;
    title: string;
    discount_amount: number;
    discount_percent: number;
    start_time: string;
    end_time: string;
    is_active: boolean;
    created_at: string;
    updated_at: string;
    products?: Product[];
}

export interface DiscountCampaignListParams {
    page?: number;
    per_page?: number;
    search?: string;
    sort_by?: string;
    sort_order?: 'asc' | 'desc';
}

export interface DiscountCampaignListResponse {
    success: boolean;
    data: DiscountCampaign[];
    meta?: {
        current_page: number;
        from: number;
        last_page: number;
        per_page: number;
        to: number;
        total: number;
    };
}

export interface DiscountCampaignResponse {
    success: boolean;
    data: DiscountCampaign;
}

const discountCampaignService = {
    async list(params: DiscountCampaignListParams = {}): Promise<DiscountCampaignListResponse> {
        const response = await api.get('/discount-campaigns', { params });
        return response.data;
    },

    async show(id: number): Promise<DiscountCampaignResponse> {
        const response = await api.get(`/discount-campaigns/${id}`);
        return response.data;
    },

    async create(data: {
        title: string;
        discount_amount: number;
        discount_percent: number;
        start_time: string;
        end_time: string;
        is_active: boolean;
        product_ids: number[];
    }): Promise<DiscountCampaignResponse> {
        const response = await api.post('/discount-campaigns', data);
        return response.data;
    },

    async update(id: number, data: {
        title: string;
        discount_amount: number;
        discount_percent: number;
        start_time: string;
        end_time: string;
        is_active: boolean;
        product_ids: number[];
    }): Promise<DiscountCampaignResponse> {
        const response = await api.put(`/discount-campaigns/${id}`, data);
        return response.data;
    },

    async delete(id: number): Promise<{ success: boolean; message: string }> {
        const response = await api.delete(`/discount-campaigns/${id}`);
        return response.data;
    },
};

export default discountCampaignService;
