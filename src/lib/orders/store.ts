import { commitTransaction, createLocalReq, initTransaction, killTransaction, type Payload } from 'payload'

import { orderCode, type NewOrder } from '@/lib/orders/create'

// Saves a new order and gives it its code (PS-1001 upward, from the database id) in one transaction,
// so no order is ever left without its real code. Server only: Orders can't be written through the API.
export function insertOrder(payload: Payload) {
  return async (data: NewOrder): Promise<{ id: number | string; code: string }> => {
    const req = await createLocalReq({}, payload)
    await initTransaction(req)
    try {
      // The code column is unique and required; a placeholder holds it until the id is known.
      const doc = await payload.create({ collection: 'orders', data: { ...data, code: `new-${data.accessTokenHash.slice(0, 24)}` }, overrideAccess: true, depth: 0, req })
      const code = orderCode(doc.id)
      await payload.update({ collection: 'orders', id: doc.id, data: { code }, overrideAccess: true, depth: 0, req })
      await commitTransaction(req)
      return { id: doc.id, code }
    } catch (error) {
      await killTransaction(req)
      throw error
    }
  }
}
