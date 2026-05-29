import React, { useState, useEffect } from 'react';
import { ingredientAPI, stockInAPI } from '../services/api';
import { Plus, AlertTriangle, ArrowDownToLine, Pencil, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';

const fmt = (n) => Number(n||0).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const EMPTY_FORM = { name:'', unit:'กก.', quantity:0, min_quantity:0, cost_per_unit:0, category:'เนื้อสัตว์' };
const CATEGORIES = ['เนื้อสัตว์','ธัญพืช','เครื่องปรุง','บรรจุภัณฑ์','อื่นๆ'];
const UNITS = ['กก.','ก.','ลิตร','มล.','ขวด','มัด','ถุง','เมตร','ชิ้น','แพ็ค'];

export default function StockPage({ onRefreshAlerts }) {
  const [ingredients, setIngredients] = useState([]);
  const [showAdd, setShowAdd] = useState(false);
  const [showStockIn, setShowStockIn] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [stockInForm, setStockInForm] = useState({ ingredient_id:'', quantity:0, cost_per_unit:0, supplier:'', received_date: new Date().toISOString().split('T')[0], note:'' });
  const [filterAlert, setFilterAlert] = useState(false);

  useEffect(() => { load(); }, []);

  const load = async () => {
    const res = await ingredientAPI.getAll();
    setIngredients(res.data.data || []);
  };

  const handleSave = async () => {
    try {
      if (editItem) {
        await ingredientAPI.update(editItem.id, form);
        toast.success('อัพเดทสำเร็จ');
      } else {
        await ingredientAPI.create(form);
        toast.success('เพิ่มวัตถุดิบสำเร็จ');
      }
      setShowAdd(false); setEditItem(null); setForm(EMPTY_FORM);
      load(); onRefreshAlerts?.();
    } catch (e) { toast.error(e.response?.data?.error || 'เกิดข้อผิดพลาด'); }
  };

  const handleEdit = (item) => {
    setEditItem(item);
    setForm({ name:item.name, unit:item.unit, quantity:item.quantity, min_quantity:item.min_quantity, cost_per_unit:item.cost_per_unit, category:item.category });
    setShowAdd(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('ลบวัตถุดิบนี้?')) return;
    await ingredientAPI.delete(id);
    toast.success('ลบสำเร็จ');
    load(); onRefreshAlerts?.();
  };

  const handleStockIn = async () => {
    try {
      await stockInAPI.create(stockInForm);
      toast.success('รับสต็อกสำเร็จ! ✅');
      setShowStockIn(false);
      setStockInForm({ ingredient_id:'', quantity:0, cost_per_unit:0, supplier:'', received_date: new Date().toISOString().split('T')[0], note:'' });
      load(); onRefreshAlerts?.();
    } catch (e) { toast.error(e.response?.data?.error || 'เกิดข้อผิดพลาด'); }
  };

  const displayed = filterAlert ? ingredients.filter(i => i.low_stock_alert) : ingredients;
  const alertCount = ingredients.filter(i => i.low_stock_alert).length;

  return (
    <div>
      <div className="section-header mb-4">
        <div>
          <div className="section-title">จัดการสต็อกวัตถุดิบ</div>
          {alertCount > 0 && (
            <div className="flex items-center gap-2 mt-4 text-sm" style={{ color:'var(--danger)' }}>
              <AlertTriangle size={14}/> ใกล้หมด {alertCount} รายการ
            </div>
          )}
        </div>
        <div className="flex gap-2">
          <button className={`btn btn--sm ${filterAlert ? 'btn--danger' : 'btn--ghost'}`}
            onClick={() => setFilterAlert(!filterAlert)}>
            <AlertTriangle size={13}/> {filterAlert ? 'ดูทั้งหมด' : 'เฉพาะใกล้หมด'}
          </button>
          <button className="btn btn--ghost btn--sm" onClick={() => setShowStockIn(true)}>
            <ArrowDownToLine size={14}/> รับสต็อก
          </button>
          <button className="btn btn--primary btn--sm" onClick={() => { setEditItem(null); setForm(EMPTY_FORM); setShowAdd(true); }}>
            <Plus size={14}/> เพิ่มวัตถุดิบ
          </button>
        </div>
      </div>

      {/* Add/Edit Modal */}
      {showAdd && (
        <div className="modal-overlay" onClick={() => setShowAdd(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-title">{editItem ? '✏️ แก้ไขวัตถุดิบ' : '➕ เพิ่มวัตถุดิบ'}</div>
            <div className="form-grid">
              <div className="form-group" style={{ gridColumn:'1/-1' }}>
                <label>ชื่อวัตถุดิบ</label>
                <input value={form.name} onChange={e => setForm(f => ({...f, name:e.target.value}))} placeholder="เช่น เนื้อหมู" />
              </div>
              <div className="form-group">
                <label>หมวดหมู่</label>
                <select value={form.category} onChange={e => setForm(f => ({...f, category:e.target.value}))}>
                  {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>หน่วย</label>
                <select value={form.unit} onChange={e => setForm(f => ({...f, unit:e.target.value}))}>
                  {UNITS.map(u => <option key={u}>{u}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>จำนวนคงเหลือ</label>
                <input type="number" step="0.001" value={form.quantity} onChange={e => setForm(f => ({...f, quantity:e.target.value}))} />
              </div>
              <div className="form-group">
                <label>จำนวนขั้นต่ำ (แจ้งเตือน)</label>
                <input type="number" step="0.001" value={form.min_quantity} onChange={e => setForm(f => ({...f, min_quantity:e.target.value}))} />
              </div>
              <div className="form-group">
                <label>ต้นทุนต่อหน่วย (฿)</label>
                <input type="number" step="0.01" value={form.cost_per_unit} onChange={e => setForm(f => ({...f, cost_per_unit:e.target.value}))} />
              </div>
              <div className="form-group">
                <label>มูลค่าสต็อก</label>
                <div style={{ padding:'10px 12px', background:'var(--bg3)', borderRadius:'var(--radius)', color:'var(--primary)', fontWeight:700, fontFamily:'var(--font-mono)' }}>
                  ฿{fmt(form.quantity * form.cost_per_unit)}
                </div>
              </div>
            </div>
            <div className="modal-actions">
              <button className="btn btn--ghost" onClick={() => setShowAdd(false)}>ยกเลิก</button>
              <button className="btn btn--primary" onClick={handleSave}>บันทึก</button>
            </div>
          </div>
        </div>
      )}

      {/* Stock-in Modal */}
      {showStockIn && (
        <div className="modal-overlay" onClick={() => setShowStockIn(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-title">📥 รับสต็อกวัตถุดิบ</div>
            <div className="form-grid">
              <div className="form-group" style={{ gridColumn:'1/-1' }}>
                <label>วัตถุดิบ</label>
                <select value={stockInForm.ingredient_id} onChange={e => setStockInForm(f => ({...f, ingredient_id:e.target.value}))}>
                  <option value="">-- เลือกวัตถุดิบ --</option>
                  {ingredients.map(i => <option key={i.id} value={i.id}>{i.name} (คงเหลือ: {Number(i.quantity).toFixed(3)} {i.unit})</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>จำนวนที่รับ</label>
                <input type="number" step="0.001" value={stockInForm.quantity} onChange={e => setStockInForm(f => ({...f, quantity:e.target.value}))} />
              </div>
              <div className="form-group">
                <label>ราคาต่อหน่วย (฿)</label>
                <input type="number" step="0.01" value={stockInForm.cost_per_unit} onChange={e => setStockInForm(f => ({...f, cost_per_unit:e.target.value}))} />
              </div>
              <div className="form-group">
                <label>ผู้ขาย/ซัพพลายเออร์</label>
                <input value={stockInForm.supplier} onChange={e => setStockInForm(f => ({...f, supplier:e.target.value}))} placeholder="ชื่อร้าน/ตลาด" />
              </div>
              <div className="form-group">
                <label>วันที่รับ</label>
                <input type="date" value={stockInForm.received_date} onChange={e => setStockInForm(f => ({...f, received_date:e.target.value}))} />
              </div>
              <div className="form-group" style={{ gridColumn:'1/-1' }}>
                <label>หมายเหตุ</label>
                <input value={stockInForm.note} onChange={e => setStockInForm(f => ({...f, note:e.target.value}))} />
              </div>
              <div className="form-group" style={{ gridColumn:'1/-1' }}>
                <label>รวมต้นทุน</label>
                <div style={{ padding:'10px 12px', background:'var(--bg3)', borderRadius:'var(--radius)', color:'var(--danger)', fontWeight:700 }}>
                  ฿{fmt(stockInForm.quantity * stockInForm.cost_per_unit)}
                </div>
              </div>
            </div>
            <div className="modal-actions">
              <button className="btn btn--ghost" onClick={() => setShowStockIn(false)}>ยกเลิก</button>
              <button className="btn btn--primary" onClick={handleStockIn}>ยืนยันรับสต็อก</button>
            </div>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>วัตถุดิบ</th><th>หมวดหมู่</th><th>คงเหลือ</th><th>ขั้นต่ำ</th><th>ต้นทุน/หน่วย</th><th>มูลค่าสต็อก</th><th>สถานะ</th><th>จัดการ</th></tr>
            </thead>
            <tbody>
              {displayed.map(item => (
                <tr key={item.id} className={item.low_stock_alert ? 'row--alert' : ''}>
                  <td><b>{item.name}</b></td>
                  <td><span className="chip chip--info">{item.category}</span></td>
                  <td className="amount fw-bold">{Number(item.quantity).toFixed(3)} {item.unit}</td>
                  <td className="amount text-muted">{Number(item.min_quantity).toFixed(3)} {item.unit}</td>
                  <td className="amount">฿{fmt(item.cost_per_unit)}</td>
                  <td className="amount amount--neutral">฿{fmt(item.quantity * item.cost_per_unit)}</td>
                  <td>
                    {item.low_stock_alert
                      ? <span className="chip chip--danger"><AlertTriangle size={10}/> ใกล้หมด</span>
                      : <span className="chip chip--success">ปกติ</span>
                    }
                  </td>
                  <td>
                    <div className="flex gap-2">
                      <button className="btn btn--ghost btn--sm" onClick={() => handleEdit(item)}><Pencil size={12}/></button>
                      <button className="btn btn--danger btn--sm" onClick={() => handleDelete(item.id)}><Trash2 size={12}/></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
