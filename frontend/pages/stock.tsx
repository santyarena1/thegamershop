import React, { useEffect, useMemo, useState, FormEvent } from 'react';
import axios from 'axios';

/** ------------------------------
 *  Tipos
 *  ------------------------------ */
type EstadoItem = 'Disponible' | 'Vendido' | 'Reservado' | 'RMA' | 'Defectuoso';

interface Producto {
  id: number;
  sku: string;
  nombre: string;
  marca: string;
  categoria: string;
  precioSugerido: number;
  cantidadDisponible: number;
  ultimaModificacion: string | null;
}

interface Item {
  id: number;
  productoId: number;
  serialNumber: string;
  costo: number;
  deposito: string;
  estado: EstadoItem;
  ultimaModificacion: string | null;
}

interface Historial {
  id: number;
  fecha: string;
  accion: string;
  productoNombre?: string;
  itemSerial?: string;
  detalles: any;
  texto?: string; // prettificado desde el back
}

/** ------------------------------
 *  Helpers
 *  ------------------------------ */
const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

const currency = (n: number) =>
  new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 2 }).format(
    Number.isFinite(n) ? n : 0,
  );

/** ------------------------------
 *  Página Stock
 *  ------------------------------ */
export default function StockPage() {
  // Productos / filtros / orden
  const [productos, setProductos] = useState<Producto[]>([]);
  const [search, setSearch] = useState('');
  const [filtroMarca, setFiltroMarca] = useState('');
  const [filtroCategoria, setFiltroCategoria] = useState('');
  const [filtroDeposito, setFiltroDeposito] = useState('');
  const [soloDisponibles, setSoloDisponibles] = useState(false);

  const [sortBy, setSortBy] = useState<'sku' | 'nombre' | 'marca' | 'categoria' | 'cantidadDisponible' | 'precioSugerido' | 'ultimaModificacion'>('nombre');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  // Config
  const [marcas, setMarcas] = useState<string[]>([]);
  const [categorias, setCategorias] = useState<string[]>([]);
  const [depositos, setDepositos] = useState<string[]>([]);

  // Producto (alta/edición)
  const [openProducto, setOpenProducto] = useState(false);
  const [productoEdit, setProductoEdit] = useState<Partial<Producto> | null>(null);

  // Items por producto (listado en modal con edición inline)
  const [openItems, setOpenItems] = useState(false);
  const [productoSel, setProductoSel] = useState<Producto | null>(null);
  const [items, setItems] = useState<Item[]>([]);

  // Historial
  const [openHistorial, setOpenHistorial] = useState(false);
  const [historial, setHistorial] = useState<Historial[]>([]);

  // Egreso rápido
  const [openEgreso, setOpenEgreso] = useState(false);
  const [snEgreso, setSnEgreso] = useState<string[]>([]);

  // Lector SKU (panel de acción)
  const [skuInput, setSkuInput] = useState('');
  const [productoBySku, setProductoBySku] = useState<Producto | null>(null);
  const [skuError, setSkuError] = useState('');

  // Cargar combos/config
  const loadConfig = async () => {
    const [m, c, d] = await Promise.all([
      axios.get<string[]>(`${API}/stock/marcas`),
      axios.get<string[]>(`${API}/stock/categorias`),
      axios.get<string[]>(`${API}/stock/depositos`),
    ]);
    setMarcas(m.data || []);
    setCategorias(c.data || []);
    setDepositos(d.data || []);
  };

  // Cargar productos
  const loadProductos = async () => {
    const params: any = {
      q: search || undefined,
      marca: filtroMarca || undefined,
      categoria: filtroCategoria || undefined,
      deposito: filtroDeposito || undefined,
      disponibles: soloDisponibles ? 'true' : undefined,
      sortBy,
      sortOrder,
    };
    const res = await axios.get<Producto[]>(`${API}/stock/productos`, { params });
    const mapped = (res.data || []).map((p) => ({
      ...p,
      ultimaModificacion: p.ultimaModificacion ? new Date(p.ultimaModificacion).toLocaleString('es-AR') : null,
    }));
    setProductos(mapped);
  };

  // Inicial
  useEffect(() => {
    loadConfig();
    loadProductos();
  }, []);

  // Re-cargar por cambios de filtros/orden
  useEffect(() => {
    loadProductos();
  }, [search, filtroMarca, filtroCategoria, filtroDeposito, soloDisponibles, sortBy, sortOrder]);

  /** ---------- PRODUCTOS ---------- */
  const abrirNuevoProducto = () => {
    setProductoEdit({ sku: '', nombre: '', marca: '', categoria: '', precioSugerido: 0 });
    setOpenProducto(true);
  };
  const abrirEditarProducto = (p: Producto) => {
    setProductoEdit({ ...p });
    setOpenProducto(true);
  };

  // Autogenerar SKU cuando el usuario selecciona categoría/marca (si el SKU está vacío)
  const pedirSkuSugerido = async (categoria: string, marca: string) => {
    try {
      const res = await axios.get<{ sku: string }>(`${API}/stock/sku/sugerido`, { params: { categoria, marca } });
      return res.data?.sku || '';
    } catch {
      return '';
    }
  };

  const guardarProducto = async (e: FormEvent) => {
    e.preventDefault();
    if (!productoEdit) return;

    let body: any = { ...productoEdit };

    // Si el SKU está vacío, intentamos sugerir uno automáticamente
    if (!body.sku && body.categoria && body.marca) {
      body.sku = await pedirSkuSugerido(body.categoria, body.marca);
    }

    if (body.id) {
      await axios.patch(`${API}/stock/productos/${body.id}`, body);
    } else {
      await axios.post(`${API}/stock/productos`, body);
    }
    setOpenProducto(false);
    setProductoEdit(null);
    await loadProductos();
  };

  const eliminarProducto = async (id: number, nombre: string) => {
    if (!confirm(`¿Eliminar producto "${nombre}"? Se borrarán sus items.`)) return;
    await axios.delete(`${API}/stock/productos/${id}`);
    await loadProductos();
    await abrirHistorial();
  };

  /** ---------- ITEMS (modal con edición inline) ---------- */
  const abrirItems = async (p: Producto) => {
    setProductoSel(p);
    const res = await axios.get<Item[]>(`${API}/stock/productos/${p.id}/items`);
    const mapped = (res.data || []).map((i) => ({
      ...i,
      ultimaModificacion: i.ultimaModificacion ? new Date(i.ultimaModificacion).toLocaleString('es-AR') : null,
    }));
    setItems(mapped);
    setOpenItems(true);
  };

  const agregarItems = async (serials: string[], costo: number, deposito: string) => {
    if (!productoSel) return;
    await axios.post(`${API}/stock/items`, {
      producto_id: productoSel.id,
      serial_numbers: serials,
      costo,
      deposito,
    });
    await abrirItems(productoSel);
    await loadProductos();
  };

  const actualizarItemInline = async (id: number, patch: Partial<Item>) => {
    await axios.patch(`${API}/stock/items/${id}`, patch);
    if (productoSel) await abrirItems(productoSel);
    await loadProductos();
  };

  const eliminarItem = async (item: Item) => {
    if (!confirm(`¿Eliminar item ${item.serialNumber}?`)) return;
    await axios.delete(`${API}/stock/items/${item.id}`);
    if (productoSel) await abrirItems(productoSel);
    await loadProductos();
  };

  /** ---------- EGRESO RÁPIDO ---------- */
  const confirmarEgreso = async () => {
    if (snEgreso.length === 0) return;
    try {
      await axios.post(`${API}/stock/egreso`, { serialNumbers: snEgreso });
      setSnEgreso([]);
      setOpenEgreso(false);
      await loadProductos();
      await abrirHistorial();
    } catch (e: any) {
      alert(e?.response?.data?.message || 'No se pudo egresar');
    }
  };

  /** ---------- HISTORIAL ---------- */
  const abrirHistorial = async () => {
    const res = await axios.get<Historial[]>(`${API}/stock/historial`);
    const mapped = (res.data || []).map((h) => ({
      ...h,
      fecha: h.fecha ? new Date(h.fecha).toLocaleString('es-AR') : '',
    }));
    setHistorial(mapped);
    setOpenHistorial(true);
  };

  /** ---------- LECTOR SKU (panel acción) ---------- */
  const buscarSku = async () => {
    const sku = skuInput.trim();
    if (!sku) {
      setProductoBySku(null);
      setSkuError('');
      return;
    }
    try {
      const res = await axios.get<Producto>(`${API}/stock/sku/${sku}`);
      setProductoBySku(res.data);
      setSkuError('');
    } catch (e: any) {
      setProductoBySku(null);
      setSkuError(e?.response?.data?.message || 'Producto no encontrado');
    }
  };

  /** ---------- Impresión de etiquetas ---------- */
  const imprimirEtiquetasProducto = (p: Producto) => {
    window.open(`${API}/stock/productos/${p.id}/imprimir_etiquetas`, '_blank');
  };
  const imprimirEtiquetaItem = (itemId: number) => {
    window.open(`${API}/stock/items/${itemId}/imprimir_etiqueta`, '_blank');
  };

  /** ---------- Render ---------- */
  return (
    <div className="p-6">
      {/* Header & navegación */}
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-3">
          {/* logo: coloca el archivo en /frontend/public/logo.png */}
          <img src="/logo.png" alt="TheGamerShop" style={{ height: 46 }} />
          <h1 className="text-2xl font-extrabold">Gestión de Stock</h1>
        </div>
        <div className="flex items-center gap-2">
          <a href="/" className="btn btn-outline-secondary">
            <i className="fa fa-home me-1" /> Inicio
          </a>

          <button
            onClick={() => {
              setOpenHistorial(true);
              abrirHistorial();
            }}
            className="btn btn-outline-secondary"
          >
            <i className="fa fa-history me-1" /> Historial
          </button>

          <button onClick={abrirNuevoProducto} className="btn btn-primary">
            <i className="fa fa-plus me-1" /> Nuevo
          </button>

          <button onClick={() => setOpenEgreso(true)} className="btn btn-outline-danger">
            <i className="fa fa-truck-loading me-1" /> Egreso rápido
          </button>
        </div>
      </div>

      {/* Buscador + filtros */}
      <div className="card card-body mb-4">
        <div className="row g-3">
          <div className="col-md-4">
            <label className="form-label">Buscar</label>
            <input className="form-control" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="SKU, SN, Producto, Marca, Categoría..." />
          </div>
          <div className="col-md-2">
            <label className="form-label">Marca</label>
            <select className="form-select" value={filtroMarca} onChange={(e) => setFiltroMarca(e.target.value)}>
              <option value="">Todas</option>
              {marcas.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label">Categoría</label>
            <select className="form-select" value={filtroCategoria} onChange={(e) => setFiltroCategoria(e.target.value)}>
              <option value="">Todas</option>
              {categorias.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label">Depósito</label>
            <select className="form-select" value={filtroDeposito} onChange={(e) => setFiltroDeposito(e.target.value)}>
              <option value="">Todos</option>
              {depositos.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-2 d-flex align-items-end gap-3">
            <div className="form-check form-switch">
              <input id="soloDisp" className="form-check-input" type="checkbox" checked={soloDisponibles} onChange={(e) => setSoloDisponibles(e.target.checked)} />
              <label htmlFor="soloDisp" className="form-check-label">
                Sólo con stock
              </label>
            </div>
            <button className="btn btn-outline-secondary" onClick={() => { setSearch(''); setFiltroMarca(''); setFiltroCategoria(''); setFiltroDeposito(''); setSoloDisponibles(false); }}>
              Limpiar
            </button>
          </div>
        </div>
      </div>

      {/* Lector de SKU */}
      <div className="card card-body mb-4">
        <h5 className="mb-3">Utilidad de lector de códigos</h5>
        <div className="row g-3">
          <div className="col-md-5">
            <div className="input-group">
              <span className="input-group-text">
                <i className="fa fa-barcode" />
              </span>
              <input
                className="form-control"
                placeholder="Escanear o tipear SKU y Enter…"
                value={skuInput}
                onChange={(e) => setSkuInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && buscarSku()}
              />
            </div>
          </div>
          <div className="col-md-7">
            {productoBySku ? (
              <div className="alert alert-info p-2 d-flex justify-content-between align-items-center">
                <strong>{productoBySku.nombre}</strong>
                <div className="d-flex gap-2">
                  <button className="btn btn-success btn-sm" onClick={() => abrirItems(productoBySku)}>
                    <i className="fa fa-plus" /> Ingresar SN
                  </button>
                  <button className="btn btn-info btn-sm" onClick={() => abrirItems(productoBySku)}>
                    <i className="fa fa-eye" /> Ver items
                  </button>
                  {/* Bloquear egreso acá no hace falta porque egreso rápido es por lista de SN,
                      pero igual mantenemos el botón por si usás flujo directo */}
                  <button className="btn btn-danger btn-sm" onClick={() => setOpenEgreso(true)}>
                    <i className="fa fa-minus" /> Egresar
                  </button>
                </div>
              </div>
            ) : skuError ? (
              <div className="alert alert-danger p-2">{skuError}</div>
            ) : null}
          </div>
        </div>
      </div>

      {/* Tabla productos */}
      <div className="card card-body">
        <div className="table-responsive">
          <table className="table table-hover align-middle">
            <thead>
              <tr>
                {[
                  { key: 'sku', label: 'SKU' },
                  { key: 'nombre', label: 'Producto' },
                  { key: 'marca', label: 'Marca' },
                  { key: 'categoria', label: 'Categoría' },
                  { key: 'cantidadDisponible', label: 'Cant. Disp.' },
                  { key: 'precioSugerido', label: 'Precio Sug.' },
                  { key: 'ultimaModificacion', label: 'Últ. Modif.' },
                ].map((col) => (
                  <th
                    key={col.key}
                    className="sortable"
                    onClick={() => setSortOrder(sortBy === (col.key as any) ? (sortOrder === 'asc' ? 'desc' : 'asc') : 'asc')}
                    style={{ cursor: 'pointer' }}
                  >
                    {col.label} <i className="fas fa-sort" />
                  </th>
                ))}
                <th className="text-end">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {productos.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center text-muted py-4">
                    No hay productos con esos filtros.
                  </td>
                </tr>
              ) : (
                productos.map((p) => (
                  <tr key={p.id}>
                    <td>{p.sku || '—'}</td>
                    <td className="fw-semibold">{p.nombre}</td>
                    <td>{p.marca || '—'}</td>
                    <td>{p.categoria || '—'}</td>
                    <td className="text-center">
                      <span className="badge bg-primary rounded-pill fs-6">{p.cantidadDisponible || 0}</span>
                    </td>
                    <td>{currency(p.precioSugerido || 0)}</td>
                    <td>{p.ultimaModificacion || '—'}</td>
                    <td className="text-end">
                      <button className="btn btn-sm btn-outline-secondary me-1" title="Editar" onClick={() => abrirEditarProducto(p)}>
                        <i className="fa fa-edit" />
                      </button>
                      <button className="btn btn-sm btn-outline-primary me-1" title="Items" onClick={() => abrirItems(p)}>
                        <i className="fa fa-barcode" />
                      </button>
                      <button className="btn btn-sm btn-outline-info me-1" title="Etiquetas" onClick={() => imprimirEtiquetasProducto(p)}>
                        <i className="fa fa-print" />
                      </button>
                      <button className="btn btn-sm btn-outline-danger" title="Eliminar" onClick={() => eliminarProducto(p.id, p.nombre)}>
                        <i className="fa fa-trash" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ----- Modal Producto ----- */}
      {openProducto && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-40 flex items-center justify-center">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl p-4 relative">
            <button className="btn btn-sm btn-light position-absolute top-0 end-0 m-2" onClick={() => setOpenProducto(false)}>
              ✕
            </button>
            <h5 className="mb-3">{productoEdit?.id ? 'Editar Producto' : 'Nuevo Producto'}</h5>
            <form onSubmit={guardarProducto} className="row g-3">
              <div className="col-md-4">
                <label className="form-label">SKU</label>
                <input
                  className="form-control"
                  value={productoEdit?.sku || ''}
                  onChange={(e) => setProductoEdit((prev) => ({ ...(prev || {}), sku: e.target.value }))}
                  placeholder="(auto si dejás vacío)"
                />
              </div>
              <div className="col-md-8">
                <label className="form-label">Nombre</label>
                <input
                  className="form-control"
                  value={productoEdit?.nombre || ''}
                  onChange={(e) => setProductoEdit((prev) => ({ ...(prev || {}), nombre: e.target.value }))}
                  required
                />
              </div>
              <div className="col-md-6">
                <label className="form-label">Marca</label>
                <select
                  className="form-select"
                  value={productoEdit?.marca || ''}
                  onChange={async (e) => {
                    const marca = e.target.value;
                    setProductoEdit((prev) => ({ ...(prev || {}), marca }));
                    if (!(productoEdit?.sku) && (productoEdit?.categoria || '')) {
                      const sku = await pedirSkuSugerido(productoEdit?.categoria || '', marca);
                      setProductoEdit((prev) => ({ ...(prev || {}), sku }));
                    }
                  }}
                >
                  <option value="">Seleccione…</option>
                  {marcas.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-md-6">
                <label className="form-label">Categoría</label>
                <select
                  className="form-select"
                  value={productoEdit?.categoria || ''}
                  onChange={async (e) => {
                    const categoria = e.target.value;
                    setProductoEdit((prev) => ({ ...(prev || {}), categoria }));
                    if (!(productoEdit?.sku) && (productoEdit?.marca || '')) {
                      const sku = await pedirSkuSugerido(categoria, productoEdit?.marca || '');
                      setProductoEdit((prev) => ({ ...(prev || {}), sku }));
                    }
                  }}
                >
                  <option value="">Seleccione…</option>
                  {categorias.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-md-6">
                <label className="form-label">Precio sugerido</label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  className="form-control"
                  value={productoEdit?.precioSugerido ?? 0}
                  onChange={(e) => setProductoEdit((prev) => ({ ...(prev || {}), precioSugerido: parseFloat(e.target.value) }))}
                />
              </div>
              <div className="col-12 d-flex justify-content-end gap-2">
                <button type="button" onClick={() => setOpenProducto(false)} className="btn btn-light">
                  Cancelar
                </button>
                <button type="submit" className="btn btn-danger">
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ----- Modal Items (edición INLINE) ----- */}
      {openItems && productoSel && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-40 flex items-center justify-center">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-5xl p-4 relative">
            <button className="btn btn-sm btn-light position-absolute top-0 end-0 m-2" onClick={() => setOpenItems(false)}>
              ✕
            </button>
            <h5 className="mb-3">
              Items de: <strong>{productoSel.nombre}</strong>
            </h5>

            {/* Alta rápida de varios SN */}
            <div className="bg-light p-3 rounded mb-3">
              <div className="row g-2 align-items-end">
                <div className="col-md-6">
                  <label className="form-label">Números de serie (uno por línea)</label>
                  <textarea id="snBulk" className="form-control" rows={3} placeholder={'SN123\nSN124\n...'} />
                </div>
                <div className="col-md-3">
                  <label className="form-label">Costo (c/u)</label>
                  <input id="costoBulk" type="number" min={0} step="0.01" className="form-control" />
                </div>
                <div className="col-md-3">
                  <label className="form-label">Depósito</label>
                  <select id="depBulk" className="form-select" defaultValue="">
                    <option value="">Seleccione…</option>
                    {depositos.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-12">
                  <button
                    className="btn btn-success w-100"
                    onClick={() => {
                      const raw = (document.getElementById('snBulk') as HTMLTextAreaElement).value;
                      const costo = parseFloat((document.getElementById('costoBulk') as HTMLInputElement).value || '0') || 0;
                      const dep = (document.getElementById('depBulk') as HTMLSelectElement).value;
                      const serials = raw.split('\n').map((s) => s.trim()).filter(Boolean);
                      if (serials.length === 0) return;
                      agregarItems(serials, costo, dep);
                      (document.getElementById('snBulk') as HTMLTextAreaElement).value = '';
                      (document.getElementById('costoBulk') as HTMLInputElement).value = '';
                    }}
                  >
                    Agregar Items
                  </button>
                </div>
              </div>
            </div>

            {/* Tabla items con edición inline */}
            <div className="table-responsive">
              <table className="table table-sm table-striped table-bordered">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>SN</th>
                    <th style={{ width: 160 }}>Estado</th>
                    <th>Costo</th>
                    <th style={{ width: 180 }}>Depósito</th>
                    <th>Últ. mov.</th>
                    <th className="text-end">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {items.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="text-center text-muted">
                        No hay items
                      </td>
                    </tr>
                  ) : (
                    items.map((it) => (
                      <tr key={it.id}>
                        <td>{it.id}</td>
                        <td>{it.serialNumber}</td>
                        <td>
                          {/* EDITAR ESTADO inline */}
                          <select
                            className="form-select form-select-sm"
                            value={it.estado}
                            onChange={(e) => actualizarItemInline(it.id, { estado: e.target.value as EstadoItem })}
                          >
                            {(['Disponible', 'Vendido', 'Reservado', 'RMA', 'Defectuoso'] as EstadoItem[]).map((e) => (
                              <option key={e} value={e}>
                                {e}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td>{currency(it.costo)}</td>
                        <td>
                          {/* EDITAR DEPÓSITO inline */}
                          <select
                            className="form-select form-select-sm"
                            value={it.deposito || ''}
                            onChange={(e) => actualizarItemInline(it.id, { deposito: e.target.value })}
                          >
                            <option value="">Seleccione…</option>
                            {depositos.map((d) => (
                              <option key={d} value={d}>
                                {d}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td>{it.ultimaModificacion || '—'}</td>
                        <td className="text-end">
                          <button className="btn btn-sm btn-outline-info me-1" onClick={() => imprimirEtiquetaItem(it.id)} title="Imprimir etiqueta">
                            <i className="fa fa-print" />
                          </button>
                          <button className="btn btn-sm btn-outline-danger" onClick={() => eliminarItem(it)} title="Eliminar">
                            <i className="fa fa-trash" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ----- Modal Historial ----- */}
      {openHistorial && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-40 flex items-center justify-center">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl p-4 relative">
            <button className="btn btn-sm btn-light position-absolute top-0 end-0 m-2" onClick={() => setOpenHistorial(false)}>
              ✕
            </button>
            <h5 className="mb-3">Historial de movimientos</h5>
            <div className="table-responsive">
              <table className="table table-sm table-striped">
                <thead>
                  <tr>
                    <th>Fecha</th>
                    <th>Acción</th>
                    <th>Producto/Item</th>
                    <th>Detalle</th>
                  </tr>
                </thead>
                <tbody>
                  {historial.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="text-center text-muted">
                        Sin registros
                      </td>
                    </tr>
                  ) : (
                    historial.map((h) => (
                      <tr key={h.id}>
                        <td>{h.fecha}</td>
                        <td>{h.accion}</td>
                        <td>{h.productoNombre || h.itemSerial || ''}</td>
                        <td>{h.texto || JSON.stringify(h.detalles || {})}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ----- Modal Egreso Rápido ----- */}
      {openEgreso && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-40 flex items-center justify-center">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-3xl p-4 relative">
            <button className="btn btn-sm btn-light position-absolute top-0 end-0 m-2" onClick={() => setOpenEgreso(false)}>
              ✕
            </button>
            <h5 className="mb-3">Egreso rápido</h5>
            <div className="mb-3">
              <input
                className="form-control"
                placeholder="Escanee o ingrese SN y presione Enter…"
                onKeyDown={async (e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    const sn = (e.target as HTMLInputElement).value.trim();
                    if (!sn) return;
                    try {
                      // validación en el back: no permite egresar si ya está Vendido
                      const res = await axios.get(`${API}/stock/items/sn/${sn}`);
                      const item: Item = res.data;
                      if (item.estado !== 'Disponible') {
                        alert(`El item ${sn} no está disponible (estado: ${item.estado}).`);
                      } else if (!snEgreso.includes(sn)) {
                        setSnEgreso((prev) => [...prev, sn]);
                      }
                    } catch {
                      alert('SN no encontrado');
                    } finally {
                      (e.target as HTMLInputElement).value = '';
                    }
                  }
                }}
              />
            </div>
            <table className="table table-sm">
              <thead>
                <tr>
                  <th>SN</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {snEgreso.map((sn) => (
                  <tr key={sn}>
                    <td>{sn}</td>
                    <td>
                      <button className="btn btn-sm btn-outline-danger" onClick={() => setSnEgreso((prev) => prev.filter((x) => x !== sn))}>
                        Quitar
                      </button>
                    </td>
                  </tr>
                ))}
                {snEgreso.length === 0 && (
                  <tr>
                    <td colSpan={2} className="text-center text-muted">
                      Sin SN cargados
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
            <div className="text-end">
              <button className="btn btn-danger" onClick={confirmarEgreso} disabled={snEgreso.length === 0}>
                Egresar todos
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
