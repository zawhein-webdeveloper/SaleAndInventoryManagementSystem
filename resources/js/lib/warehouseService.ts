import api from "./axios"

export interface Warehouse {
  id: number
  name: string
  phone?: string
  address?: string
  created_at?: string
  updated_at?: string
}

export interface WarehouseListResponse {
  success: boolean
  data: {
    data: Warehouse[]
    current_page: number
    per_page: number
    total: number
    last_page: number
  }
}

export interface WarehouseResponse {
  success: boolean
  message?: string
  data?: Warehouse
  errors?: Record<string, string[]>
}

class WarehouseService {
  /**
   * Get paginated list of warehouses
   */
  async list(params?: {
    page?: number
    per_page?: number
    search?: string
    sort_by?: string
    sort_order?: "asc" | "desc"
  }): Promise<WarehouseListResponse> {
    try {
      const response = await api.get<WarehouseListResponse>("/warehouses", {
        params,
      })
      return response.data
    } catch (error: any) {
      throw error.response?.data || {
        success: false,
        message: "Failed to fetch warehouses",
      }
    }
  }

  /**
   * Get all warehouses (for dropdowns)
   */
  async all(): Promise<{ success: boolean; data: Warehouse[] }> {
    try {
      const response = await api.get("/warehouses/all")
      return response.data
    } catch (error: any) {
      throw error.response?.data || {
        success: false,
        message: "Failed to fetch warehouses",
      }
    }
  }

  /**
   * Get single warehouse by ID
   */
  async get(id: number): Promise<WarehouseResponse> {
    try {
      const response = await api.get<WarehouseResponse>(`/warehouses/${id}`)
      return response.data
    } catch (error: any) {
      throw error.response?.data || {
        success: false,
        message: "Failed to fetch warehouse",
      }
    }
  }

  /**
   * Create new warehouse
   */
  async create(data: {
    name: string
    phone?: string
    address?: string
  }): Promise<WarehouseResponse> {
    try {
      const response = await api.post<WarehouseResponse>("/warehouses", data)
      return response.data
    } catch (error: any) {
      throw error.response?.data || {
        success: false,
        message: "Failed to create warehouse",
        errors: error.response?.data?.errors,
      }
    }
  }

  /**
   * Update warehouse
   */
  async update(
    id: number,
    data: {
      name: string
      phone?: string
      address?: string
    }
  ): Promise<WarehouseResponse> {
    try {
      const response = await api.put<WarehouseResponse>(
        `/warehouses/${id}`,
        data
      )
      return response.data
    } catch (error: any) {
      throw error.response?.data || {
        success: false,
        message: "Failed to update warehouse",
        errors: error.response?.data?.errors,
      }
    }
  }

  /**
   * Delete warehouse
   */
  async delete(id: number): Promise<{ success: boolean; message: string }> {
    try {
      const response = await api.delete(`/warehouses/${id}`)
      return response.data
    } catch (error: any) {
      throw error.response?.data || {
        success: false,
        message: "Failed to delete warehouse",
      }
    }
  }
}

export default new WarehouseService()

