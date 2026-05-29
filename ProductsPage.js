import React, { useState, useEffect } from 'react';
import { productAPI, ingredientAPI, recipeAPI } from '../services/api';
import { Plus, Pencil, Trash2, ChefHat, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';

const fmt = (n) => Number(n||0).toLocaleString('th-TH', {minimumFractionDigits:2,maximumFractionDigits:2});
const CATS = ['แหนมหมู','แหนมวัน','ไส้กรอกอีสาน','อื่นๆ'];
const EMPTY = { name:'', category:'แหนมหมู', selling_price:0, unit:'ชิ้น', stock:0, min_stock:5 };

export default function ProductsPage({ onRefreshAlerts }) {
  const [products, setProducts] = useState([]);
  const [ingredients, setIngredients] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [showRecipe, setShowRecipe] = useState(null); // product
  const [editItem, setEditItem] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [recipe, setRecipe] = useState([]);
  const [recipeForm, setRecipeForm] = useState({ ingredient_id:'', quantity_per_unit:0 });

  useEffect(() => { loadAll(); }, []);

  const loadAll = async () => {
    const [pRes, iRes] = await Promise.all([productAPI.getAll(), ingredientAPI.getAll()]);
    setProducts(pRes.data.data || []);
    setIngredients(iRes.data.data || []);
  };

  const loadRecipe = async (productId) => {
    const res = await recipeAPI.getByProduct(productId);
    setRecipe(res.data.data || []);
  };

  const handleSave = async () => {
    try {
      if (editItem) { await productAPI.update(editItem.id, form); toast.success('อัพเดทสำเร็จ'); }
      else { await productAPI.create(form); toast.success('เพิ่มสินค้าสำเร็จ'); }
      setShowForm(false); setEditItem(null); setForm(EMPTY);
      loadAll(); onRefreshAlerts?.();
    } catch(e) { toast.error('เกิดข้อผิดพลาด'); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('ลบสินค้านี้?')) return;
    await productAPI.delete(id); toast.success('ลบสำเร็จ');
    loadAll(); onRefreshAlerts?.();
  };

  const handleOpenRecipe = async (product) => {
    setShowRecipe(product);
    await loadRecipe(product.id);
  };

  const handleAddRecipe = async () => {
    if (!recipeForm.ingredient_id || !recipeForm.quantity_per_unit) return toast.error('กรุณากรอกข้อมูล');
    try {
      await recipeAPI.create(showRecipe.id, recipeForm);
      toast.success('เพิ่มส่วนผสมสำเร็จ');
      setRecipeForm({ ingredient_id:'', quantity_per_unit:0 });
      loadRecipe(showRecipe.id);
    } catch(e) { toast.error('เกิดข้อผิดพลาด'); }
  };

  const handleDeleteRecipe = async (id) => {
    await recipeAPI.delete(id); toast.success('ลบสำเร็จ');
    loadRecipe(showRecipe.id);
  };

  const totalCostInRecipe = recipe.reduce((s,r) => s + parseFloat(r.line_cost||0), 0);

  return (
    <div>
      <div className="section-header mb-4">
        <div className="section-title">🌶️ สินค้า & สูตร</div>
        <button className="btn btn--primary btn--sm" onClick={() => { setEditItem(null); setForm(EMPTY); setShowForm(true); }}>
          <Plus size={14}/> เพิ่มสินค้า
        </button>
      </div>

      {/* Add/Edit Product */}
      {showForm && (
        <div className="modal-overlay" onClick={() => setShowForm(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-title">{editItem ? '✏️ แก้ไขสินค้า' : '➕ เพิ่มสินค้า'}</div>
            <div className="form-grid">
              <div className="form-group" style={{gridColumn:'1/-1'}}>
                <label>ชื่อสินค้า</label>
                <input value={form.name} onChange={e => setForm(f=>({...f,name:e.target.value}))} placeholder="เช่น แหนมหมูห่อใบตอง (กลาง)" />
              </div>
              <div className="form-group">
                <label>ประเภท</label>
                <select value={form.category} onChange={e => setForm(f=>({...f,category:e.target.value}))}>
                  {CATS.map(c => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>หน่วย</label>
                <input value={form.unit} onChange={e => setForm(f=>({...f,unit:e.target.value}))} />
              </div>
              <div className="form-group">
                <label>ราคาขาย (฿)</label>
                <input type="number" step="0.01" value={form.selling_price} onChange={e => setForm(f=>({...f,selling_price:e.target.value}))} />
              </div>
              <div className="form-group">
                <label>สต็อกเริ่มต้น</label>
                <input type="number" value={form.stock} onChange={e => setForm(f=>({...f,stock:e.target.value}))} />
              </div>
              <div className="form-group">
                <label>ขั้นต่ำแจ้งเตือน</label>
                <input type="number" value={form.min_stock} onChange={e => setForm(f=>({...f,min_stock:e.target.value}))} />
              </div>
            </div>
            <div className="modal-actions">
              <button className="btn btn--ghost" onClick={() => setShowForm(false)}>ยกเลิก</button>
              <button className="btn btn--primary" onClick={handleSave}>บันทึก</button>
            </div>
          </div>
        </div>
      )}

      {/* Recipe Modal */}
      {showRecipe && (
        <div className="modal-overlay" onClick={() => setShowRecipe(null)}>
          <div className="modal" style={{maxWidth:620}} onClick={e => e.stopPropagation()}>
            <div className="modal-title"><ChefHat size={18}/> สูตร — {showRecipe.name}</div>

            {recipe.length > 0 ? (
              <div className="table-wrap mb-4">
                <table>
                  <thead><tr><th>วัตถุดิบ</th><th>ปริมาณ/ชิ้น</th><th>ต้นทุน/ชิ้น</th><th></th></tr></thead>
                  <tbody>
                    {recipe.map(r => (
                      <tr key={r.id}>
                        <td>{r.ingredient_name}</td>
                        <td className="amount">{Number(r.quantity_per_unit).toFixed(4)} {r.unit}</td>
                        <td className="amount amount--neg">฿{fmt(r.line_cost)}</td>
                        <td><button className="btn btn--danger btn--sm" onClick={() => handleDeleteRecipe(r.id)}><Trash2 size={11}/></button></td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td colSpan={2} className="fw-bold" style={{color:'var(--text)'}}>ต้นทุนรวม/ชิ้น</td>
                      <td className="amount amount--neg fw-bold">฿{fmt(totalCostInRecipe)}</td>
                      <td></td>
                    </tr>
                    <tr>
                      <td colSpan={2} style={{color:'var(--accent2)', fontWeight:700}}>กำไรประมาณ/ชิ้น</td>
                      <td className="amount amount--pos fw-bold">฿{fmt(showRecipe.selling_price - totalCostInRecipe)}</td>
                      <td></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            ) : <div className="empty text-sm mb-4">ยังไม่มีสูตร</div>}

            <hr className="divider" />
            <div className="card-title mt-4">➕ เพิ่มส่วนผสม</div>
            <div className="form-grid" style={{gridTemplateColumns:'2fr 1fr auto'}}>
              <div className="form-group">
                <label>วัตถุดิบ</label>
                <select value={recipeForm.ingredient_id} onChange={e => setRecipeForm(f=>({...f,ingredient_id:e.target.value}))}>
                  <option value="">-- เลือก --</option>
                  {ingredients.map(i => <option key={i.id} value={i.id}>{i.name} ({i.unit})</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>ปริมาณ/ชิ้น</label>
                <input type="number" step="0.0001" min="0" value={recipeForm.quantity_per_unit}
                  onChange={e => setRecipeForm(f=>({...f,quantity_per_unit:e.target.value}))} />
              </div>
              <div className="form-group">
                <label>&nbsp;</label>
                <button className="btn btn--primary" onClick={handleAddRecipe}><Plus size={14}/></button>
              </div>
            </div>

            <div className="modal-actions">
              <button className="btn btn--ghost" onClick={() => setShowRecipe(null)}>ปิด</button>
            </div>
          </div>
        </div>
      )}

      {/* Products list by category */}
      {CATS.map(cat => {
        const catProducts = products.filter(p => p.category === cat);
        if (catProducts.length === 0) return null;
        return (
          <div key={cat} className="card mb-4">
            <div className="card-title">{cat}</div>
            <div className="table-wrap">
              <table>
                <thead><tr><th>ชื่อสินค้า</th><th>ราคาขาย</th><th>สต็อก</th><th>ขั้นต่ำ</th><th>สถานะ</th><th>จัดการ</th></tr></thead>
                <tbody>
                  {catProducts.map(p => (
                    <tr key={p.id} className={p.low_stock_alert ? 'row--alert' : ''}>
                      <td><b>{p.name}</b></td>
                      <td className="amount amount--neutral">฿{fmt(p.selling_price)}</td>
                      <td className="amount fw-bold">{p.stock} {p.unit}</td>
                      <td className="text-muted">{p.min_stock}</td>
                      <td>
                        {p.low_stock_alert
                          ? <span className="chip chip--danger"><AlertTriangle size={10}/> ใกล้หมด</span>
                          : <span className="chip chip--success">ปกติ</span>
                        }
                      </td>
                      <td>
                        <div className="flex gap-2">
                          <button className="btn btn--ghost btn--sm" onClick={() => handleOpenRecipe(p)}>
                            <ChefHat size={12}/> สูตร
                          </button>
                          <button className="btn btn--ghost btn--sm" onClick={() => { setEditItem(p); setForm({name:p.name,category:p.category,selling_price:p.selling_price,unit:p.unit,stock:p.stock,min_stock:p.min_stock}); setShowForm(true); }}>
                            <Pencil size={12}/>
                          </button>
                          <button className="btn btn--danger btn--sm" onClick={() => handleDelete(p.id)}>
                            <Trash2 size={12}/>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );
      })}
    </div>
  );
}
