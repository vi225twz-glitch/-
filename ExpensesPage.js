import React, { useState, useEffect } from 'react';
import { expenseAPI } from '../services/api';
import { Plus, Trash2, Pencil } from 'lucide-react';
import toast from 'react-hot-toast';

const fmt = (n) => Number(n||0).toLocaleString('th-TH', {minimumFractionDigits:2, maximumFractionDigits:2});
const EXPENSE_CATS = ['ค่าแรง','ค่าน้ำ','ค่าไฟ','ค่าแก๊ส','ค่าบรรจุภัณฑ์','ค่าขนส่ง','ค่าเช่า','ค่าซ่อม','อื่นๆ'];

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [filterDate, setFilterDate] = useState(new Date().toISOString().split('T')[0]);
  const [form, setForm] = useState({ expense_date: new Date().toISOString().split('T')[0], category:'ค่าแรง', description:'', amount:0 });

  useEffect(() => { load(); }, [filterDate]);

  const load = async () => {
    const res = await expenseAPI.getAll({ date: filterDate });
    setExpenses(res.data.data || []);
  };

  const handleSave = async () => {
    try {
      if (editItem) { await expenseAPI.update(editItem.id, form); toast.success('อัพเดทสำเร็จ'); }
      else { await expenseAPI.create(form); toast.success('บันทึกรายจ่ายสำเร็จ'); }
      setShowForm(false); setEditItem(null);
      setForm({ expense_date: filterDate, category:'ค่าแรง', description:'', amount:0 });
      load();
    } catch(e) { toast.error('เกิดข้อผิดพลาด'); }
  };

  const handleEdit = (item) => {
    setEditItem(item);
    setForm({ expense_date:item.expense_date?.split('T')[0], category:item.category, description:item.description, amount:item.amount });
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('ลบรายจ่ายนี้?')) return;
    await expenseAPI.delete(id);
    toast.success('ลบสำเร็จ'); load();
  };

  const total = expenses.reduce((s,r) => s + parseFloat(r.amount), 0);
  const byCat = expenses.reduce((acc, e) => {
    acc[e.category] = (acc[e.category] || 0) + parseFloat(e.amount);
    return acc;
  }, {});

  return (
    <div>
      <div className="section-header mb-4">
        <div>
          <div className="section-title">💸 รายจ่าย</div>
          <div className="text-sm text-muted mt-4">รวม: <span style={{color:'var(--danger)',fontWeight:700}}>฿{fmt(total)}</span></div>
        </div>
        <div className="flex gap-2 items-center">
          <input type="date" value={filterDate} onChange={e => setFilterDate(e.target.value)} style={{width:160}} />
          <button className="btn btn--primary btn--sm" onClick={() => { setEditItem(null); setForm({expense_date:filterDate,category:'ค่าแรง',description:'',amount:0}); setShowForm(true); }}>
            <Plus size={14}/> เพิ่มรายจ่าย
          </button>
        </div>
      </div>

      {showForm && (
        <div className="modal-overlay" onClick={() => setShowForm(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-title">{editItem ? '✏️ แก้ไขรายจ่าย' : '➕ เพิ่มรายจ่าย'}</div>
            <div className="form-grid">
              <div className="form-group">
                <label>วันที่</label>
                <input type="date" value={form.expense_date} onChange={e => setForm(f=>({...f,expense_date:e.target.value}))} />
              </div>
              <div className="form-group">
                <label>หมวดหมู่</label>
                <select value={form.category} onChange={e => setForm(f=>({...f,category:e.target.value}))}>
                  {EXPENSE_CATS.map(c => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group" style={{gridColumn:'1/-1'}}>
                <label>รายละเอียด</label>
                <input value={form.description} onChange={e => setForm(f=>({...f,description:e.target.value}))} placeholder="เช่น ค่าแรงพนักงาน 2 คน" />
              </div>
              <div className="form-group">
                <label>จำนวน (฿)</label>
                <input type="number" step="0.01" value={form.amount} onChange={e => setForm(f=>({...f,amount:e.target.value}))} />
              </div>
            </div>
            <div className="modal-actions">
              <button className="btn btn--ghost" onClick={() => setShowForm(false)}>ยกเลิก</button>
              <button className="btn btn--primary" onClick={handleSave}>บันทึก</button>
            </div>
          </div>
        </div>
      )}

      {/* Category summary */}
      {Object.keys(byCat).length > 0 && (
        <div className="card mb-4">
          <div className="card-title">แยกตามหมวดหมู่</div>
          <div style={{display:'flex',flexWrap:'wrap',gap:8}}>
            {Object.entries(byCat).map(([cat, amt]) => (
              <div key={cat} style={{background:'var(--bg3)',borderRadius:'var(--radius)',padding:'8px 14px',border:'1px solid var(--border)'}}>
                <div className="text-xs text-muted">{cat}</div>
                <div className="amount amount--neg fw-bold">฿{fmt(amt)}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="card">
        <div className="table-wrap">
          {expenses.length === 0 ? (
            <div className="empty">ยังไม่มีรายจ่าย</div>
          ) : (
            <table>
              <thead><tr><th>หมวดหมู่</th><th>รายละเอียด</th><th>จำนวน</th><th>จัดการ</th></tr></thead>
              <tbody>
                {expenses.map(e => (
                  <tr key={e.id}>
                    <td><span className="chip chip--warning">{e.category}</span></td>
                    <td>{e.description}</td>
                    <td className="amount amount--neg fw-bold">฿{fmt(e.amount)}</td>
                    <td>
                      <div className="flex gap-2">
                        <button className="btn btn--ghost btn--sm" onClick={() => handleEdit(e)}><Pencil size={12}/></button>
                        <button className="btn btn--danger btn--sm" onClick={() => handleDelete(e.id)}><Trash2 size={12}/></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={2} className="fw-bold" style={{color:'var(--text)'}}>รวมรายจ่ายทั้งหมด</td>
                  <td className="amount amount--neg fw-bold" style={{fontSize:16}}>฿{fmt(total)}</td>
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
