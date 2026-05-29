import React, { useState, useEffect } from 'react';
import { dashboardAPI, dailyUsageAPI, salesAPI } from '../services/api';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { TrendingUp, TrendingDown, Package, ShoppingBag, FlaskConical } from 'lucide-react';
import { format } from 'date-fns';
import { th } from 'date-fns/locale';

const fmt = (n) => Number(n || 0).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [weekly, setWeekly] = useState([]);
  const [todayUsage, setTodayUsage] = useState([]);
  const [todaySales, setTodaySales] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAll();
  }, []);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [sumRes, weekRes, usageRes, salesRes] = await Promise.all([
        dashboardAPI.getSummary(),
        dashboardAPI.getWeekly(),
        dailyUsageAPI.getToday(),
        salesAPI.getTodaySummary()
      ]);
      setSummary(sumRes.data);
      setWeekly(weekRes.data.data.map(r => ({
        ...r,
        date: r.sale_date ? r.sale_date.split('T')[0] : r.sale_date,
        revenue: parseFloat(r.revenue), profit: parseFloat(r.profit), cost: parseFloat(r.cost)
      })));
      setTodayUsage(usageRes.data.data || []);
      setTodaySales(salesRes.data.byProduct || []);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  if (loading) return <div className="loading">กำลังโหลด...</div>;

  const today = summary?.today || {};
  const alerts = summary?.alerts || {};

  return (
    <div>
      {/* Stat cards */}
      <div className="stats-grid">
        <div className="stat-card stat-card--revenue">
          <div className="stat-label">💰 รายรับวันนี้</div>
          <div className="stat-value stat-value--revenue">฿{fmt(today.revenue)}</div>
          <div className="stat-sub">{summary?.today?.transactions || 0} รายการ</div>
        </div>
        <div className="stat-card stat-card--cost">
          <div className="stat-label">📦 ต้นทุนสินค้า</div>
          <div className="stat-value stat-value--cost">฿{fmt(today.cost)}</div>
          <div className="stat-sub">วัตถุดิบ ฿{fmt(today.ingredient_cost)}</div>
        </div>
        <div className="stat-card stat-card--expense">
          <div className="stat-label">💸 ค่าใช้จ่ายอื่น</div>
          <div className="stat-value stat-value--expense">฿{fmt(today.expenses)}</div>
        </div>
        <div className="stat-card stat-card--profit">
          <div className="stat-label">📈 กำไรสุทธิวันนี้</div>
          <div className={`stat-value ${today.net_profit >= 0 ? 'stat-value--profit' : 'stat-value--cost'}`}>
            ฿{fmt(today.net_profit)}
          </div>
          <div className="stat-sub">เดือนนี้ ฿{fmt(summary?.month?.profit)}</div>
        </div>
      </div>

      {/* Alerts */}
      {(alerts.low_ingredients > 0 || alerts.low_products > 0) && (
        <div className="card mb-4" style={{ borderColor: 'rgba(224,80,80,0.4)', background: 'rgba(224,80,80,0.05)' }}>
          <div className="flex items-center gap-2" style={{ color: 'var(--danger)' }}>
            <span style={{ fontSize: 18 }}>⚠️</span>
            <span className="fw-bold">แจ้งเตือนสต็อกใกล้หมด</span>
          </div>
          <div className="mt-4 flex gap-2">
            {alerts.low_ingredients > 0 && (
              <span className="chip chip--danger"><Package size={11} /> วัตถุดิบ {alerts.low_ingredients} รายการ</span>
            )}
            {alerts.low_products > 0 && (
              <span className="chip chip--danger"><ShoppingBag size={11} /> สินค้า {alerts.low_products} รายการ</span>
            )}
          </div>
        </div>
      )}

      {/* Weekly chart + Today ingredient usage side by side */}
      <div className="grid-2 mb-4" style={{ alignItems: 'start' }}>
        <div className="card">
          <div className="card-title">📊 รายรับ-กำไร 7 วันล่าสุด</div>
          {weekly.length === 0 ? (
            <div className="empty">ยังไม่มีข้อมูล</div>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={weekly}>
                <XAxis dataKey="date" tick={{ fill: 'var(--text3)', fontSize: 11 }} />
                <YAxis tick={{ fill: 'var(--text3)', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{ background: 'var(--card2)', border: '1px solid var(--border2)', borderRadius: 8 }}
                  labelStyle={{ color: 'var(--text)', fontWeight: 600 }}
                />
                <Legend />
                <Bar dataKey="revenue" name="รายรับ" fill="var(--primary)" radius={[4,4,0,0]} />
                <Bar dataKey="profit" name="กำไร" fill="var(--accent2)" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Today ingredient usage */}
        <div className="card">
          <div className="card-title"><FlaskConical size={13} style={{ display:'inline', marginRight:6 }} />ส่วนผสมที่ใช้วันนี้</div>
          {todayUsage.length === 0 ? (
            <div className="empty text-sm">ยังไม่มีการบันทึกการใช้วัตถุดิบ</div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>วัตถุดิบ</th><th>ใช้ไป</th><th>ต้นทุน</th></tr>
                </thead>
                <tbody>
                  {todayUsage.map((r, i) => (
                    <tr key={i}>
                      <td>{r.ingredient_name}</td>
                      <td className="amount">{Number(r.total_used).toFixed(3)} {r.unit}</td>
                      <td className="amount amount--neg">฿{fmt(r.total_cost)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan={2} style={{ fontWeight: 700, color: 'var(--text)' }}>รวมต้นทุนวัตถุดิบ</td>
                    <td className="amount amount--neg fw-bold">
                      ฿{fmt(todayUsage.reduce((s,r) => s + Number(r.total_cost), 0))}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Today sales breakdown */}
      {todaySales.length > 0 && (
        <div className="card">
          <div className="card-title">🛒 สินค้าที่ขายวันนี้</div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>สินค้า</th><th>จำนวน</th><th>ส่วนลด/แถม</th><th>รายรับ</th><th>ต้นทุน</th><th>กำไร</th></tr>
              </thead>
              <tbody>
                {todaySales.map((r, i) => (
                  <tr key={i}>
                    <td>{r.product_name}</td>
                    <td className="amount">{r.qty_sold}</td>
                    <td>
                      {r.discount_type === 'discount' && <span className="chip chip--warning">ลด ฿{fmt(r.total_discount)}</span>}
                      {r.discount_type === 'free' && <span className="chip chip--info">แถม {r.total_discount} ชิ้น</span>}
                      {r.discount_type === 'none' && <span className="chip chip--success">ราคาปกติ</span>}
                    </td>
                    <td className="amount amount--neutral">฿{fmt(r.revenue)}</td>
                    <td className="amount amount--neg">฿{fmt(r.cost)}</td>
                    <td className="amount amount--pos">฿{fmt(r.profit)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
