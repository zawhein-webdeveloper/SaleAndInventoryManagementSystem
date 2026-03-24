import api from '@/lib/axios';

interface ThemeResponse {
    success: boolean;
    data?: {
        brand_color?: string;
    };
    message?: string;
}

class ThemeService {
    async updateBrand(color: string): Promise<ThemeResponse> {
        const response = await api.post<ThemeResponse>('/ui/brand', {
            brand_color: color,
        });
        return response.data;
    }

    async resetBrand(): Promise<ThemeResponse> {
        const response = await api.delete<ThemeResponse>('/ui/brand');
        return response.data;
    }
}

export default new ThemeService();
