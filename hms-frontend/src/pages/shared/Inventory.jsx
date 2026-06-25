import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { inventoryService } from '../../services'
import toast from 'react-hot-toast'

const STATUS_CONFIG = {
  available:    { label: 'Available',    cls: 'bg-emerald-50 text-emerald-600', icon: 'check_circle' },
  in_use:       { label: 'In Use',       cls: 'bg-blue-50 text-blue-600',       icon: 'sports_handball' },
  under_repair: { label: 'Under Repair', cls: 'bg-amber-50 text-amber-600',     icon: 'build' },
  damaged:      { label: 'Damaged',      cls: 'bg-red-50 text-red-500',         icon: 'broken_image' },
}

export default function Inventory() {
  const queryClient = useQueryClient()
  const { data: qData, isLoading } = useQuery({ queryKey: ['inventory'], queryFn: inventoryService.getAll })
  const { data: alertData } = useQuery({ queryKey: ['inventoryAlerts'], queryFn: inventoryService.getAlerts })

  const assets = qData?.data || []
  const alerts = alertData?.data || []

  const updateMut = useMutation({
    mutationFn: ({ id, payload }) => inventoryService.update(id, payload),
    onSuccess: () => { toast.success('Inventory updated'); queryClient.invalidateQueries(['inventory']) },
  })

  const statusMut = useMutation({
    mutationFn: ({ id, status }) => inventoryService.updateStatus(id, status),
    onSuccess: (_, vars) => { toast.success(`Marked as ${vars.status}`); queryClient.invalidateQueries(['inventory']); queryClient.invalidateQueries(['inventoryAlerts']) },
  })

  const deleteMut = useMutation({
    mutationFn: inventoryService.delete,
    onSuccess: () => { toast.success('Asset deleted'); queryClient.invalidateQueries(['inventory']) },
    onError: () => toast.error('Delete failed'),
  })

  const createMut = useMutation({
    mutationFn: inventoryService.create,
    onSuccess: () => { toast.success('Asset added'); queryClient.invalidateQueries(['inventory']); setAddModal(false); setAddForm({ name: '', category: 'Furniture', quantity: 1, low_stock_threshold: 10 }) },
    onError: err => toast.error(err.response?.data?.message || 'Failed'),
  })

  const [editId, setEditId]     = useState(null)
  const [editData, setEditData] = useState({ total: 0, maintenance: 0 })
  const [addModal, setAddModal] = useState(false)
  const [addForm, setAddForm]   = useState({ name: '', category: 'Furniture', quantity: 1, low_stock_threshold: 10 })
  const [deleteConfirm, setDeleteConfirm] = useState(null)

  const overallTotal = assets.reduce((acc, a) => acc + (a.total_quantity || 0), 0)
  const overallMaint = assets.reduce((acc, a) => acc + (a.maintenance_quantity || 0), 0)

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-end gap-4">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tighter text-slate-900">Inventory Management</h2>
          <p className="text-slate-500 mt-1 text-sm">Track hostel assets, furniture, and maintenance status.</p>
        </div>
        <button onClick={() => setAddModal(true)}
          className="flex items-center gap-2 bg-[#1e30b2] text-white px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-indigo-800 transition-colors shadow-sm">
          <span className="material-symbols-outlined text-[18px]">add</span> Add Item
        </button>
      </div>

      {/* Low Stock Alert */}
      {alerts.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3">
          <span className="material-symbols-outlined text-amber-600 text-[20px] mt-0.5">warning</span>
          <div>
            <p className="font-bold text-amber-800 text-sm">Low Stock Alert — {alerts.length} item{alerts.length > 1 ? 's' : ''} below threshold</p>
            <p className="text-amber-700 text-xs mt-0.5">{alerts.map(a => a.name).join(', ')}</p>
          </div>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { label: 'Total Assets', value: overallTotal, icon: 'inventory_2', color: 'text-indigo-600', bg: 'bg-indigo-50' },
          { label: 'Under Maintenance', value: overallMaint, icon: 'build', color: 'text-amber-600', bg: 'bg-amber-50' },
          { label: 'Ready / Available', value: overallTotal - overallMaint, icon: 'check_circle', color: 'text-emerald-600', bg: 'bg-emerald-50' },
        ].map(stat => (
          <div key={stat.label} className="bg-white rounded-3xl p-6 shadow-sm flex items-center gap-4">
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${stat.bg}`}>
              <span className={`material-symbols-outlined text-[24px] ${stat.color}`}>{stat.icon}</span>
            </div>
            <div>
              <p className="text-2xl font-extrabold text-slate-900">{isLoading ? '...' : stat.value}</p>
              <p className="text-xs font-bold text-slate-400 tracking-wider uppercase mt-0.5">{stat.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white rounded-3xl shadow-sm overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead>
            <tr className="border-b border-slate-50">
              {['Asset Name', 'Category', 'Qty', 'Maintenance', 'Status', 'Quick Actions', 'Edit'].map(h => (
                <th key={h} className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-slate-400">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan={7} className="p-8 text-center text-slate-400">Loading inventory...</td></tr>
            ) : assets.map(a => {
              const sc = STATUS_CONFIG[a.status] || STATUS_CONFIG.available
              return (
                <tr key={a.asset_id} className={`border-b border-slate-50 hover:bg-slate-50/50 ${a.is_low_stock ? 'bg-amber-50/30' : ''}`}>
                  <td className="px-6 py-4 font-bold text-slate-800">
                    {a.name}
                    {a.is_low_stock && <span className="ml-2 text-[9px] font-bold bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded-full">LOW</span>}
                  </td>
                  <td className="px-6 py-4 text-xs font-semibold text-slate-500">{a.category}</td>
                  <td className="px-6 py-4">
                    {editId === a.asset_id
                      ? <input type="number" className="w-20 bg-white border border-slate-200 rounded px-2 py-1" value={editData.total} onChange={e => setEditData({ ...editData, total: Number(e.target.value) })} />
                      : <span className="font-bold">{a.total_quantity}</span>}
                  </td>
                  <td className="px-6 py-4">
                    {editId === a.asset_id
                      ? <input type="number" className="w-20 bg-white border border-slate-200 rounded px-2 py-1" value={editData.maintenance} onChange={e => setEditData({ ...editData, maintenance: Number(e.target.value) })} />
                      : <span className="text-amber-600 font-bold">{a.maintenance_quantity}</span>}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1 w-fit ${sc.cls}`}>
                      <span className="material-symbols-outlined text-[12px]">{sc.icon}</span>
                      {sc.label}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex gap-1.5 flex-wrap">
                      {a.status !== 'available' && (
                        <button onClick={() => statusMut.mutate({ id: a.asset_id, status: 'available' })}
                          className="text-[10px] font-bold px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-colors whitespace-nowrap">
                          ✓ Repaired
                        </button>
                      )}
                      {a.status !== 'damaged' && (
                        <button onClick={() => statusMut.mutate({ id: a.asset_id, status: 'damaged' })}
                          className="text-[10px] font-bold px-2 py-1 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition-colors whitespace-nowrap">
                          ✗ Damaged
                        </button>
                      )}
                      {a.status !== 'under_repair' && (
                        <button onClick={() => statusMut.mutate({ id: a.asset_id, status: 'under_repair' })}
                          className="text-[10px] font-bold px-2 py-1 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100 transition-colors whitespace-nowrap">
                          🔧 Repair
                        </button>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    {editId === a.asset_id ? (
                      <div className="flex gap-2">
                        <button onClick={() => { updateMut.mutate({ id: a.asset_id, payload: { total: editData.total, maintenance: editData.maintenance } }); setEditId(null) }}
                          className="text-emerald-600 hover:underline font-bold text-xs">Save</button>
                        <button onClick={() => setEditId(null)} className="text-slate-400 hover:underline font-bold text-xs">Cancel</button>
                      </div>
                    ) : (
                      <div className="flex gap-2">
                        <button onClick={() => { setEditId(a.asset_id); setEditData({ total: a.total_quantity, maintenance: a.maintenance_quantity }) }}
                          className="text-[#1e30b2] hover:underline font-bold text-xs"><span className="material-symbols-outlined text-[14px] align-text-bottom">edit</span></button>
                        <button onClick={() => setDeleteConfirm(a.asset_id)}
                          className="text-red-500 hover:underline font-bold text-xs"><span className="material-symbols-outlined text-[14px] align-text-bottom">delete</span></button>
                      </div>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Add Modal */}
      {addModal && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl w-full max-w-sm p-8 shadow-2xl">
            <h3 className="text-xl font-extrabold text-slate-900 mb-6">Add Inventory Item</h3>
            <div className="space-y-4">
              {[['name','Item Name','text'],['category','Category','text'],['quantity','Quantity','number'],['low_stock_threshold','Low Stock Alert At','number']].map(([key, label, type]) => (
                <div key={key}>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">{label}</label>
                  <input type={type} value={addForm[key]} onChange={e => setAddForm({ ...addForm, [key]: type === 'number' ? Number(e.target.value) : e.target.value })}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20" />
                </div>
              ))}
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setAddModal(false)} className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100">Cancel</button>
              <button onClick={() => createMut.mutate(addForm)} disabled={createMut.isPending || !addForm.name}
                className="flex-1 py-2.5 rounded-xl text-sm font-semibold bg-[#1e30b2] text-white hover:bg-indigo-800 disabled:opacity-60">
                Add Item
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirm */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl w-full max-w-sm p-8 shadow-2xl text-center">
            <h3 className="text-lg font-extrabold text-slate-900 mb-2">Delete Asset?</h3>
            <p className="text-slate-500 text-sm mb-6">This action is permanent and cannot be undone.</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteConfirm(null)} className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100">Cancel</button>
              <button onClick={() => deleteMut.mutate(deleteConfirm)} disabled={deleteMut.isPending}
                className="flex-1 py-2.5 rounded-xl text-sm font-semibold bg-red-500 text-white hover:bg-red-600 disabled:opacity-60">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
