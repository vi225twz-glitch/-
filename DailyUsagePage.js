import React, { useState, useEffect } from 'react';
import { dailyUsageAPI, ingredientAPI } from '../services/api';
import { Plus, FlaskConical } from 'lucide-react';
import toast from 'react-hot-toast';

const fmt = (n) => Number(n||0).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function DailyUsagePage() {
  const [usage, setUsage] = useState([]);
  const [grandTotal, setGrandTotal] = useState(0);
  const [ingredients, setIngredients] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [form, setForm] = useState({ ingredient_id:'', quantity_used:0, usage_date: new Date().toISOString().split('T')[0], note:'' });

  useEffect(() => { loadIngredients(); }, []);
  useEffect(() => { loadUsage(); }, [selectedDate]);

  const loadIngredients = async () => {
    const res = await ingredientAPI.getAll();
    setIngredients(res.data.data || []);
  };

  const loadUsage = async () => {
    if (selectedDate === new Date().toISOString().split('T')[0]) {
      const res = await dailyUsageAPI.getToday();
      setUsage(res.data.data || []);
      setGrandTotal(res.data.grand_total || 0);
    } else {
      const res = await dailyUsageAPI.getByDate(selectedDate);
      setUsage(res.data.data || []);
      setGrandTotal(res.data.data?.reduce((s,r) => s + Number(r.total_cost), 0) || 0);
    }
  };

  const handleSubmit = async () => {
    if (!form.ingredient_id || !form.quantity_used) return toast.error('กรุณากรอกข้อมูลให้ครบ');
    try {
      await dailyUsageAPI.create({ ...form, usage_date: selectedDate });
      toast.success('บันทึกการใช้วัตถุดิบสำเร็จ');
      setShowForm(false);
      setForm({ ingredient_id:'', quantity_used:0, usage_date: selectedDate, note:'' });
      loadUsage(); loadIngredients();
    } catch(e) { toast.error(e.response?.data?.error || 'เกิดข้อผิดพลาด'); }
  };

  const selectedIng = ingredients.find(i => i.id === parseInt(form.ingredient_id));

  return (
    <div>
      <div className="section-header mb-4">
        <div>
          <div className="section-title">🌶️ ส่วนผสมที่ใช้วันนี้</div>
          <div className="text-sm text-muted mt-4">ต้นทุนวัตถุดิบทั้งหมด: <span style={{color:'var(--danger)', fontWeight:700}}>฿{fmt(grandTotal)}</span></div>
        </div>
        <div className="flex gap-2 items-center">
          <input type="date" value={selectedDate} onChange={e => setSelectedDate(e.target.value)} style={{width:160}} />
          <button className="btn btn--primary btn--sm" onClick={() => setShowForm(true)}>
            <Plus size={14}/> บันทึกการใช้
          </button>
        </div>
      </div>

      {showForm && (
        <div className="modal-overlay" onClick={() => setShowForm(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-title"><FlaskConical size={18}/> บันทึกการใช้วัตถุดิบ</div>
            <div className="form-grid">
              <div className="form-group" style={{gridColumn:'1/-1'}}>
                <label>วัตถุดิบ</label>
                <select value={form.ingredient_id} onChange={e => setForm(f => ({...f, ingredient_id:e.target.value}))}>
                  <option value="">-- เลือกวัตถุดิบ --</option>
                  {ingredients.map(i => (
                    <option key={i.id} value={i.id}>
                      {i.name} (คงเหลือ: {Number(i.quantity).toFixed(3)} {i.unit}, ต้นทุน ฿{fmt(i.cost_per_unit)}/{i.unit})
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>จำนวนที่ใช้ ({selectedIng?.unit || ''})</label>
                <input type="number" step="0.001" min="0" value={form.quantity_used}
                  onChange={e => setForm(f => ({...f, quantity_used:e.target.value}))} />
              </div>
              {selectedIng && (
                <div className="form-group">
                  <label>ต้นทุน</label>
                  <div style={{padding:'10px 12px', background:'var(--bg3)', borderRadius:'var(--radius)', color:'var(--danger)', fontWeight:700}}>
                    ฿{fmt(form.quantity_used * selectedIng.cost_per_unit)}
                  </div>
                </div>
              )}
              <div className="form-group" style={{gridColumn:'1/-1'}}>
                <label>หมายเหตุ (เช่น ทำแหนม 50 ห่อ)</label>
                <input value={form.note} onChange={e => setForm(f => ({...f, note:e.target.value}))} />
              </div>
            </div>
            <div className="modal-actions">
              <button className="btn btn--ghost" onClick={() => setShowForm(false)}>ยกเลิก</button>
              <button className="btn btn--primary" onClick={handleSubmit}>บันทึก</button>
            </div>
          </div>
        </div>
      )}

      {/* Summary card */}
      <div className="card mb-4" style={{background:'linear-gradient(135deg, var(--card) 0%, var(--bg3) 100%)'}}>
        <div className="card-title">📋 สรุปการใช้วัตถุดิบ — {new Date(selectedDate + 'T00:00:00').toLocaleDateString('th-TH', {dateStyle:'long'})}</div>
        {usage.length === 0 ? (
          <div className="empty">ยังไม่มีการบันทึกการใช้วัตถุดิบในวันนี้<br/><span className="text-xs">การใช้วัตถุดิบจะถูกบันทึกอัตโนมัติเมื่อมีการขาย หรือเพิ่มด้วยตนเอง</span></div>
        ) : (
          <>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>วัตถุดิบ</th><th>จำนวนที่ใช้</th><th>ต้นทุนต่อหน่วย</th><th>ต้นทุนรวม</th><th>หมายเหตุ</th></tr>
                </thead>
                <tbody>
                  {usage.map((r, i) => (
                    <tr key={i}>
                      <td><b>{r.ingredient_name}</b></td>
                      <td className="amount fw-bold" style={{color:'var(--warning)'}}>
                        {Number(r.total_used).toFixed(3)} {r.unit}
                      </td>
                      <td className="amount text-muted">฿{fmt(r.avg_cost)}/{r.unit}</td>
                      <td className="amount amount--neg fw-bold">฿{fmt(r.total_cost)}</td>
                      <td className="text-xs text-muted">{r.notes || '-'}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan={3} className="fw-bold" style={{color:'var(--text)'}}>รวมต้นทุนวัตถุดิบทั้งหมด</td>
                    <td className="amount amount--neg fw-bold" style={{fontSize:16}}>฿{fmt(grandTotal)}</td>
                    <td></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
