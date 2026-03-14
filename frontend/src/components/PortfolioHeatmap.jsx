import React, { useEffect, useState, useRef } from 'react';
import ReactECharts from 'echarts-for-react';
import * as echarts from 'echarts';

const PortfolioHeatmap = ({ token, onLogout }) => {
  const chartRef = useRef(null);
  const [data, setData] = useState([]);
  const [totals, setTotals] = useState({ usd: 0, try: 0 });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [symbol, setSymbol] = useState('');
  const [quantity, setQuantity] = useState('');
  const [cost, setCost] = useState('');
  const [costCurrency, setCostCurrency] = useState('TRY');
  const [sector, setSector] = useState('');
  const [displayCurrency, setDisplayCurrency] = useState('TRY');
  const [selectedSector, setSelectedSector] = useState('All');
  const [isGrouped, setIsGrouped] = useState(true);
  
  // Sıralama State'i
  const [sortConfig, setSortConfig] = useState({ key: 'value_usd', direction: 'desc' });

  const [editId, setEditId] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [lang, setLang] = useState(localStorage.getItem('appLang') || 'TR');

  const translations = {
    TR: {
      title: "FinTrack\nPORTFÖY",
      refresh: "CANLI GÜNCELLEME",
      refreshing: "GÜNCELLENİYOR...",
      switchView: "GÖRÜNÜMÜ DEĞİŞTİR",
      addAsset: "VARLIK EKLE",
      updateAsset: "GÜNCELLE",
      cancel: "İPTAL",
      symbol: "Sembol",
      qty: "Adet",
      avgCost: "Ort. Maliyet",
      sector: "Sektör",
      currentPrice: "Güncel Fiyat",
      totalValue: "Toplam Maliyet",
      marketValue: "Piyasa Değeri",
      profitLoss: "Kar/Zarar Durumu",
      actions: "İşlem",
      switchUser: "KULLANICI DEĞİŞTİR",
      shutdown: "SİSTEMİ KAPAT",
      all: "Hepsi",
      confirmDelete: "Bu varlığı silmek istiyor musunuz?",
      totalLabel: "TOPLAM PORTFÖY DEĞERİ"
    },
    EN: {
      title: "FinTrack\nPORTFOLIO",
      refresh: "LIVE UPDATE",
      refreshing: "UPDATING...",
      switchView: "SWITCH VIEW",
      addAsset: "ADD ASSET",
      updateAsset: "UPDATE",
      cancel: "CANCEL",
      symbol: "Symbol",
      qty: "Quantity",
      avgCost: "Avg. Cost",
      sector: "Sector",
      currentPrice: "Current Price",
      totalValue: "Total Cost",
      marketValue: "Market Value",
      profitLoss: "Profit/Loss Status",
      actions: "Actions",
      switchUser: "SWITCH USER",
      shutdown: "SHUTDOWN SERVER",
      all: "All",
      confirmDelete: "Remove asset?",
      totalLabel: "TOTAL ASSET VALUE"
    }
  };

  const t = translations[lang];

  const fetchPortfolio = (isManual = false) => {
    if (isManual) setRefreshing(true);
    else setLoading(true);

    fetch(`http://127.0.0.1:8000/api/portfolio?t=${Date.now()}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(response => { if(response.status === 401) onLogout(); return response.json(); })
      .then(data => {
        setData(data.portfolio || []);
        setTotals({ usd: data.total_usd || 0, try: data.total_try || 0 });
        setLoading(false);
        setRefreshing(false);
      })
      .catch(() => { setLoading(false); setRefreshing(false); });
  };

  useEffect(() => {
    fetchPortfolio();
    const handleResize = () => chartRef.current?.getEchartsInstance().resize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Sıralama Fonksiyonu
  const handleSort = (key) => {
    let direction = 'desc';
    if (sortConfig.key === key && sortConfig.direction === 'desc') {
      direction = 'asc';
    }
    setSortConfig({ key, direction });
  };

  const filteredData = (selectedSector === 'All' || selectedSector === 'Hepsi') ? data : data.filter(item => item.sector === selectedSector);
  
  // Sıralanmış Veri
  const sortedData = [...filteredData].sort((a, b) => {
    if (a[sortConfig.key] < b[sortConfig.key]) return sortConfig.direction === 'asc' ? -1 : 1;
    if (a[sortConfig.key] > b[sortConfig.key]) return sortConfig.direction === 'asc' ? 1 : -1;
    return 0;
  });

  const getChartData = () => {
    const formatItem = (item) => ({
      name: item.name,
      value: item.value_usd, 
      p_l: item.p_l,
      itemStyle: { color: item.p_l > 0 ? '#28a745' : (item.p_l < 0 ? '#dc3545' : '#444') },
      label: { show: true, formatter: `{b}\n%${item.p_l}`, fontSize: 12, fontWeight: 'bold' }
    });
    if (!isGrouped) return filteredData.map(formatItem);
    const groups = {};
    filteredData.forEach(item => {
      const sName = item.sector || "Other";
      if (!groups[sName]) groups[sName] = [];
      groups[sName].push(formatItem(item));
    });
    return Object.keys(groups).map(s => ({ name: s, children: groups[s] }));
  };

  const option = {
    backgroundColor: '#111',
    tooltip: { show: true },
    series: [{
      type: 'treemap',
      left: 0, top: 0, right: 0, bottom: 0,
      width: '100%', height: '100%',
      roam: false, nodeClick: false, breadcrumb: { show: false },
      data: getChartData(),
      levels: [
        { 
          itemStyle: { borderColor: '#111', borderWidth: 2, gapWidth: 2 }, 
          upperLabel: { show: isGrouped, height: 30, color: '#aaa', backgroundColor: '#222', fontSize: 12, align: 'center', verticalAlign: 'middle' } 
        },
        { itemStyle: { borderColor: '#111', borderWidth: 1 } }
      ]
    }]
  };

  const formatPremiumPrice = (val) => {
    const parts = val.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).split(',');
    return (
      <h1 style={{ margin: 0, fontSize: '48px', fontWeight: '900', color: '#fff', letterSpacing: '-1px', lineHeight: '1' }}>
        {parts[0]}<span style={{ fontSize: '26px', color: '#666', fontWeight: '400' }}>,{parts[1]}</span>
      </h1>
    );
  };

  return (
    <div style={{ width: '98%', maxWidth: '2400px', margin: '0 auto', padding: '20px', backgroundColor: '#0a0a0a', minHeight: '100vh', color: '#eee', fontFamily: 'Inter, sans-serif' }}>
      
      {/* HEADER */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '25px' }}>
          <h2 style={{ margin: 0, color: '#007bff', fontWeight: '900', fontSize: '28px', whiteSpace: 'pre-line', lineHeight: '1.1' }}>{t.title}</h2>
          <div style={{ background: '#111', padding: '4px', borderRadius: '8px', border: '1px solid #333', display: 'flex' }}>
            <button onClick={() => {setLang('TR'); localStorage.setItem('appLang','TR')}} style={{ padding: '5px 12px', background: lang === 'TR' ? '#333' : 'transparent', border: 'none', color: '#fff', cursor: 'pointer', borderRadius: '6px', fontSize: '11px', fontWeight: 'bold' }}>TR</button>
            <button onClick={() => {setLang('EN'); localStorage.setItem('appLang','EN')}} style={{ padding: '5px 12px', background: lang === 'EN' ? '#333' : 'transparent', border: 'none', color: '#fff', cursor: 'pointer', borderRadius: '6px', fontSize: '11px', fontWeight: 'bold' }}>EN</button>
          </div>
        </div>

        <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '8px' }}>
          <div style={{ fontSize: '11px', color: '#666', fontWeight: '800', letterSpacing: '1.5px' }}>{t.totalLabel}</div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '12px' }}>
            <span style={{ fontSize: '24px', color: '#007bff', fontWeight: '800' }}>{displayCurrency === 'USD' ? '$' : '₺'}</span>
            {formatPremiumPrice(totals[displayCurrency === 'USD' ? 'usd' : 'try'])}
          </div>
          <div style={{ marginTop: '8px', display: 'flex', background: '#111', padding: '3px', borderRadius: '10px', border: '1px solid #222' }}>
            <button onClick={() => setDisplayCurrency('USD')} style={{ width: '60px', padding: '6px 0', background: displayCurrency === 'USD' ? '#007bff' : 'transparent', border: 'none', color: displayCurrency === 'USD' ? '#fff' : '#555', cursor: 'pointer', borderRadius: '8px', fontSize: '11px', fontWeight: 'bold' }}>USD</button>
            <button onClick={() => setDisplayCurrency('TRY')} style={{ width: '60px', padding: '6px 0', background: displayCurrency === 'TRY' ? '#007bff' : 'transparent', border: 'none', color: displayCurrency === 'TRY' ? '#fff' : '#555', cursor: 'pointer', borderRadius: '8px', fontSize: '11px', fontWeight: 'bold' }}>TRY</button>
          </div>
        </div>
      </div>

      {/* CONTROLS */}
      <div style={{ marginBottom: '25px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#111', padding: '15px', borderRadius: '12px', border: '1px solid #222' }}>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          {["Hepsi", ...new Set(data.map(i => i.sector))].map(s => (
            <button key={s} onClick={() => setSelectedSector(s)} style={{ padding: '8px 20px', borderRadius: '25px', background: selectedSector === s ? '#007bff' : '#1a1a1a', color: '#fff', border: '1px solid #333', cursor: 'pointer', fontSize: '13px', fontWeight: '600' }}>{s}</button>
          ))}
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button onClick={() => fetchPortfolio(true)} disabled={refreshing} style={{ width: '180px', background: refreshing ? '#444' : '#28a745', color: '#fff', border: 'none', padding: '12px 0', cursor: 'pointer', fontWeight: 'bold', fontSize: '12px', borderRadius: '6px' }}>{refreshing ? t.refreshing : t.refresh}</button>
          <button onClick={() => setIsGrouped(!isGrouped)} style={{ width: '180px', background: '#222', color: '#fff', border: '1px solid #333', padding: '12px 0', cursor: 'pointer', fontSize: '12px', borderRadius: '6px' }}>{t.switchView}</button>
        </div>
      </div>

      {/* HEATMAP */}
      <div style={{ height: '550px', width: '100%', background: '#111', border: '1px solid #222', borderRadius: '12px', overflow: 'hidden', marginBottom: '30px', position: 'relative' }}>
        <ReactECharts ref={chartRef} option={option} style={{ height: '100%', width: '100%' }} />
      </div>

      {/* DATA TABLE */}
      <div style={{ background: '#111', borderRadius: '12px', border: '1px solid #222', overflow: 'hidden', marginBottom: '60px' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed' }}>
          <thead>
            <tr style={{ height: '65px', borderBottom: '2px solid #222', background: '#161616' }}>
              <th onClick={() => handleSort('name')} style={{ cursor: 'pointer', width: '14%', padding: '0 20px', textAlign: 'left', color: '#666', fontSize: '12px' }}>
                {t.symbol} {sortConfig.key === 'name' ? (sortConfig.direction === 'asc' ? ' ▲' : ' ▼') : ''}
              </th>
              <th onClick={() => handleSort('quantity')} style={{ cursor: 'pointer', width: '10%', padding: '0 20px', textAlign: 'right', color: '#666', fontSize: '12px' }}>
                {t.qty} {sortConfig.key === 'quantity' ? (sortConfig.direction === 'asc' ? ' ▲' : ' ▼') : ''}
              </th>
              <th onClick={() => handleSort(displayCurrency === 'USD' ? 'average_cost_usd' : 'average_cost_try')} style={{ cursor: 'pointer', width: '12%', padding: '0 20px', textAlign: 'right', color: '#666', fontSize: '12px' }}>
                {t.avgCost}
              </th>
              <th onClick={() => handleSort(displayCurrency === 'USD' ? 'current_price_usd' : 'current_price_try')} style={{ cursor: 'pointer', width: '12%', padding: '0 20px', textAlign: 'right', color: '#666', fontSize: '12px' }}>
                {t.currentPrice}
              </th>
              <th onClick={() => handleSort(displayCurrency === 'USD' ? 'invested_usd' : 'invested_try')} style={{ cursor: 'pointer', width: '13%', padding: '0 20px', textAlign: 'right', color: '#666', fontSize: '12px' }}>
                {t.totalValue}
              </th>
              <th onClick={() => handleSort(displayCurrency === 'USD' ? 'value_usd' : 'value_try')} style={{ cursor: 'pointer', width: '13%', padding: '0 20px', textAlign: 'right', color: '#666', fontSize: '12px' }}>
                {t.marketValue} {sortConfig.key.includes('value') ? (sortConfig.direction === 'asc' ? ' ▲' : ' ▼') : ''}
              </th>
              <th onClick={() => handleSort('p_l')} style={{ cursor: 'pointer', width: '16%', padding: '0 20px', textAlign: 'right', color: '#666', fontSize: '12px' }}>
                {t.profitLoss} {sortConfig.key === 'p_l' ? (sortConfig.direction === 'asc' ? ' ▲' : ' ▼') : ''}
              </th>
              <th style={{ width: '10%', padding: '0 20px', textAlign: 'center', color: '#666', fontSize: '12px' }}>{t.actions}</th>
            </tr>
          </thead>
          <tbody>
            {sortedData.map(item => {
              const profitAmount = (displayCurrency === 'USD' ? item.value_usd : item.value_try) - (displayCurrency === 'USD' ? item.invested_usd : item.invested_try);
              return (
                <tr key={item.id} style={{ borderBottom: '1px solid #222' }}>
                  <td style={{ padding: '20px' }}>
                    <div style={{ fontWeight: '800', fontSize: '16px' }}>{item.name}</div>
                    <div style={{ color: '#555', fontSize: '11px', fontWeight: 'bold' }}>{item.sector}</div>
                  </td>
                  <td style={{ textAlign: 'right', padding: '20px', fontFamily: 'monospace', fontSize: '15px' }}>{item.quantity?.toLocaleString()}</td>
                  <td style={{ textAlign: 'right', padding: '20px', fontFamily: 'monospace', color: '#888' }}>{displayCurrency === 'USD' ? '$' : '₺'}{(displayCurrency === 'USD' ? item.average_cost_usd : item.average_cost_try)?.toLocaleString(undefined, {minimumFractionDigits: 2})}</td>
                  <td style={{ textAlign: 'right', padding: '20px', fontFamily: 'monospace', color: '#007bff', fontWeight: 'bold' }}>{displayCurrency === 'USD' ? '$' : '₺'}{(displayCurrency === 'USD' ? item.current_price_usd : item.current_price_try)?.toLocaleString(undefined, {minimumFractionDigits: 2})}</td>
                  <td style={{ textAlign: 'right', padding: '20px', fontFamily: 'monospace', color: '#888' }}>{displayCurrency === 'USD' ? '$' : '₺'}{Math.round(displayCurrency === 'USD' ? item.invested_usd : item.invested_try).toLocaleString()}</td>
                  <td style={{ textAlign: 'right', padding: '20px', fontFamily: 'monospace', fontWeight: '800' }}>{displayCurrency === 'USD' ? '$' : '₺'}{Math.round(displayCurrency === 'USD' ? item.value_usd : item.value_try).toLocaleString()}</td>
                  <td style={{ textAlign: 'right', padding: '20px', fontFamily: 'monospace' }}>
                    <div style={{ color: item.p_l > 0 ? '#28a745' : '#dc3545', fontWeight: '900', fontSize: '18px' }}>%{item.p_l.toFixed(2)}</div>
                    <div style={{ fontSize: '12px', color: item.p_l > 0 ? '#28a745' : '#dc3545', fontWeight: '600', opacity: 0.8 }}>
                      ({profitAmount > 0 ? '+' : ''}{Math.round(profitAmount).toLocaleString()} {displayCurrency})
                    </div>
                  </td>
                  <td style={{ textAlign: 'center', padding: '20px' }}>
                    <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
                      <button onClick={() => { setEditId(item.id); setSymbol(item.name); setQuantity(item.quantity); setCost(item.average_cost); setSector(item.sector); setIsModalOpen(true); }} style={{ background: '#222', border: '1px solid #333', color: '#007bff', padding: '8px 12px', borderRadius: '6px', cursor: 'pointer' }}>✏️</button>
                      <button onClick={() => { if(window.confirm(t.confirmDelete)) fetch(`http://127.0.0.1:8000/api/portfolio/${item.id}`, {method:'DELETE', headers:{'Authorization':`Bearer ${token}`}}).then(()=>fetchPortfolio()) }} style={{ background: '#222', border: '1px solid #333', color: '#dc3545', padding: '8px 12px', borderRadius: '6px', cursor: 'pointer' }}>🗑️</button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div style={{ textAlign: 'center', paddingBottom: '50px' }}>
        <button onClick={onLogout} style={{ width: '250px', padding: '15px', background: 'transparent', color: '#666', border: '1px solid #222', borderRadius: '8px', cursor: 'pointer', marginRight: '20px', fontWeight: 'bold' }}>{t.switchUser}</button>
        <button onClick={() => fetch('http://127.0.0.1:8000/api/shutdown', {method:'POST', headers:{'Authorization':`Bearer ${token}`}}).then(()=>window.close())} style={{ width: '250px', padding: '15px', background: '#dc3545', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>{t.shutdown}</button>
      </div>

    </div>
  );
};

export default PortfolioHeatmap;