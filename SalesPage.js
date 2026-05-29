import React, { useState, useEffect } from 'react';
import { salesAPI, productAPI } from '../services/api';
import { Plus, Trash2, Tag, Gift } from 'lucide-react';
import toast from 'react-hot-toast';

const fmt = (n) => Number(n || 0).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const today = () => new Date().toISOString().split('T')[0];

export default function SalesPage({ onRefreshAlerts }) {
  const [sales, setSales] = useState([]);
  const [products, setProducts] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [filterDate, setFilterDate] = useState(today());
  const [form, setForm] = useState({
    sale_date: today(), product_id: '', quantity: 1,
    discount_type: 'none', discount_amount: 0, discount_note: ''
  });
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => { loadProducts(); }, []);
  useEffect(() => { loadSales(); }, [filterDate]);

  const loadProducts = async () => {
    const res = await productAPI.getAll();
    setProducts(res.data.data || []);
  };

  const loadSales = async () => {
    const res = await salesAPI.getAll({ date: filterDate });
    setSales(res.data.data || []);
  };

  const handleProductChange = (e) => {
    const p = products.find(x => x.id === parseInt(e.target.value));
    setSelectedProduct(p || null);
    setForm(f => ({ ...f, product_id: e.target.value }));
  };

  const calcPreview = () => {
    if (!selectedProduct) return {};
    const price = parseFloat(selectedProduct.selling_price);
    const qty = parseInt(form.quantity) || 1;
    let unit_price = price;
    let paid_qty = qty;
    if (form.discount_type === 'discount') unit_price = price - (parseFloat(form.discount_amount) || 0);
    if (form.discount_type === 'free') paid_qty = qty - (parseInt(form.discount_amount) || 0);
    const revenue = unit_price * paid_qty;
    return { price, unit_price, qty, paid_qty, revenue };
  };

  const handleSubmit = async () => {
    if (!form.product_id || !form.quantity) return toast.error('กรุณาเลือกสินค้าและจำนวน');
    setSaving(true);
    try {
      await salesAPI.create(form);
      toast.success('บันทึกการขายสำเร็จ! 🎉');
      setShowForm(false);
      setForm({ sale_date: today(), product_id: '', quantity: 1, discount_type: 'none', discount_amount: 0, discount_note: '' });
      setSelectedProduct(null);
      loadSales(); loadProducts(); onRefreshAlerts?.();
    } catch (e) {
      toast.error(e.response?.data?.error || 'เกิดข้อผิดพลาด');
    }
    setSaving(false);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('ลบรายการนี้?')) return;
    await salesAPI.delete(id);
    toast.success('ลบสำเร็จ');
    loadSales();
  };

  const totalRevenue = sales.reduce((s, r) => s + parseFloat(r.total_revenue), 0);
  const totalProfit = sales.reduce((s, r) => s + parseFloat(r.profit), 0);
  const preview = calcPreview();

  return (
    <div>
      {/* Header */}
      <div className="section-header mb-4">
        <div>
          <div className="section-title">บันทึกการขาย</div>
          {sales.length > 0 && (
            <div className="text-sm text-muted mt-4">
              รายรับ: <span style={{ color:'var(--primary)', fontWeight:700 }}>฿{fmt(totalRevenue)}</span>
              {' '}| กำไร: <span style={{ color:'var(--accent2)', fontWeight:700 }}>฿{fmt(totalProfit)}</span>
            </div>
          )}
        </div>
        <div className="flex gap-2 items-center">
          <input type="date" value={filterDate} onChange={e => setFilterDate(e.target.value)}
            style={{ width: 160 }} />
          <button className="btn btn--primary" onClick={() => setShowForm(true)}>
            <Plus size={16} /> บันทึกขาย
          </button>
        </div>
      </div>

      {/* Form Modal */}
      {showForm && (
        <div className="modal-overlay" onClick={() => setShowForm(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-title">🛒 บันทึกการขาย</div>
            <div className="form-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
              <div className="form-group" style={{ gridColumn: '1/-1' }}>
                <label>สินค้า</label>
                <select value={form.product_id} onChange={handleProductChange}>
                  <option value="">-- เลือกสินค้า --</option>
                  {['แหนมหมู','แหนมวัน','ไส้กรอกอีสาน','อื่นๆ'].map(cat => (
                    <optgroup key={cat} label={cat}>
                      {products.filter(p => p.category === cat).map(p => (
                        <option key={p.id} value={p.id}>
                          {p.name} — ฿{fmt(p.selling_price)} (เหลือ {p.stock} {p.unit})
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>จำนวน</label>
                <input type="number" min={1} value={form.quantity}
                  onChange={e => setForm(f => ({ ...f, quantity: e.target.value }))} />
              </div>
              <div className="form-group">
                <label>วันที่ขาย</label>
                <input type="date" value={form.sale_date}
                  onChange={e => setForm(f => ({ ...f, sale_date: e.target.value }))} />
              </div>

              {/* Discount section */}
              <div className="form-group" style={{ gridColumn:'1/-1' }}>
                <label>ส่วนลด / แถม</label>
                <div className="flex gap-2">
                  {['none','discount','free'].map(t => (
                    <button key={t}
                      className={`btn btn--sm ${form.discount_type === t ? 'btn--primary' : 'btn--ghost'}`}
                      onClick={() => setForm(f => ({ ...f, discount_type: t, discount_amount: 0 }))}>
                      {t === 'none' && 'ราคาปกติ'}
                      {t === 'discount' && <><Tag size={12}/> ลดราคา</>}
                      {t === 'free' && <><Gift size={12}/> แถมฟรี</>}
                    </button>
                  ))}
                </div>
              </div>

              {form.discount_type !== 'none' && (
                <>
                  <div className="form-group">
                    <label>{form.discount_type === 'discount' ? 'ลดราคา (บาท/ชิ้น)' : 'จำนวนที่แถม (ชิ้น)'}</label>
                    <input type="number" min={0} value={form.discount_amount}
                      onChange={e => setForm(f => ({ ...f, discount_amount: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label>หมายเหตุ</label>
                    <input type="text" placeholder="เช่น ลูกค้าประจำ" value={form.discount_note}
                      onChange={e => setForm(f => ({ ...f, discount_note: e.target.value }))} />
                  </div>
                </>
              )}
            </div>

            {/* Preview */}
            {selectedProduct && (
              <div className="card mt-4" style={{ background:'var(--bg3)' }}>
                <div className="card-title">ตัวอย่างการคำนวณ</div>
                <div className="grid-2 text-sm">
                  <div>ราคาปกติ: <b>฿{fmt(preview.price)}/ชิ้น</b></div>
                  <div>จำนวนที่ขาย: <b>{preview.qty} ชิ้น</b></div>
                  {form.discount_type === 'discount' && <div>ราคาหลังลด: <b style={{color:'var(--warning)'}}>฿{fmt(preview.unit_price)}/ชิ้น</b></div>}
                  {form.discount_type === 'free' && <div>ชิ้นที่ต้องจ่าย: <b style={{color:'var(--warning)'}}>{preview.paid_qty} ชิ้น</b></div>}
                  <div style={{gridColumn:'1/-1'}}>
                    <b>รายรับจริง: <span style={{color:'var(--primary)', fontSize:18}}>฿{fmt(preview.revenue)}</span></b>
                  </div>
                </div>
              </div>
            )}

            <div className="modal-actions">
              <button className="btn btn--ghost" onClick={() => setShowForm(false)}>ยกเลิก</button>
              <button className="btn btn--primary" onClick={handleSubmit} disabled={saving}>
                {saving ? 'กำลังบันทึก...' : 'บันทึกการขาย'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sales table */}
      <div className="card">
        <div className="table-wrap">
          {sales.length === 0 ? (
            <div className="empty">ยังไม่มีรายการขายในวันนี้</div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>สินค้า</th><th>จำนวน</th><th>ราคา/ชิ้น</th>
                  <th>ส่วนลด/แถม</th><th>รายรับ</th><th>ต้นทุน</th><th>กำไร</th><th></th>
                </tr>
              </thead>
              <tbody>
                {sales.map(s => (
                  <tr key={s.id}>
                    <td><b>{s.product_name}</b></td>
                    <td className="amount">{s.quantity}</td>
                    <td className="amount">฿{fmt(s.unit_price)}</td>
                    <td>
                      {s.discount_type === 'discount' && <span className="chip chip--warning"><Tag size={10}/> ลด ฿{fmt(s.discount_amount)}/ชิ้น {s.discount_note && `(${s.discount_note})`}</span>}
                      {s.discount_type === 'free' && <span className="chip chip--info"><Gift size={10}/> แถม {s.discount_amount} ชิ้น {s.discount_note && `(${s.discount_note})`}</span>}
                      {s.discount_type === 'none' && <span className="chip chip--success">ปกติ</span>}
                    </td>
                    <td className="amount amount--neutral fw-bold">฿{fmt(s.total_revenue)}</td>
                    <td className="amount amount--neg">฿{fmt(s.cost_of_goods)}</td>
                    <td className="amount amount--pos fw-bold">฿{fmt(s.profit)}</td>
                    <td>
                      <button className="btn btn--danger btn--sm" onClick={() => handleDelete(s.id)}>
                        <Trash2 size={13}/>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={4} className="fw-bold" style={{ color:'var(--text)' }}>รวมทั้งหมด</td>
                  <td className="amount amount--neutral fw-bold">฿{fmt(totalRevenue)}</td>
                  <td className="amount amount--neg fw-bold">฿{fmt(sales.reduce((s,r) => s+parseFloat(r.cost_of_goods),0))}</td>
                  <td className="amount amount--pos fw-bold">฿{fmt(totalProfit)}</td>
                  <td></td>
                </tr>
              </tfoot>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
