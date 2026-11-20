import { productsWrite, publishedOrStaff } from '@/access/products'

// Same rules as workbooks: visitors see published items only; owners and editors manage them.
export const coursesRead = publishedOrStaff
export const coursesWrite = productsWrite
export const batchesRead = publishedOrStaff
export const batchesWrite = productsWrite
