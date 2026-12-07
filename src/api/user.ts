import { apiFetch } from './fetchWrapper';
import { API_URL } from '../config';
import { GetQueryParams } from '../types/global';

export async function getUsers(
    {
        page = 1,
        page_size = 8,
        sort_by = "created_at",
        sort_order = "desc",
        search,

    }: GetQueryParams = {},

): Promise<Response> {
    const params = new URLSearchParams({
        page: String(page),
        page_size: String(page_size),
    });

    if (sort_by) params.set('sort_by', sort_by);
    if (sort_order) params.set('sort_order', sort_order);
    if (search) params.set('search', search);

    return apiFetch(`${API_URL}/users?${params.toString()}`, {
        method: 'GET',
        headers: {
            'Accept': 'application/json',
            'Content-type': 'application/json',
            'X-RESTAURANT-ID': localStorage.getItem('selectedRestaurantId') ?? '',
        },
    });
}