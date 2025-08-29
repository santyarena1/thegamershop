import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';

/** Tipo lógico de producto (SKU). */
export interface TipoProducto {
  id: number;
  sku: string;
  nombre: string;
  marca: string;
  categoria: string;
  precio_venta_sugerido: number;
  ultima_modificacion: Date | null;
}

/** Ítem individual físico. */
export interface ItemIndividual {
  id: number;
  producto_id: number;
  serial_number: string;
  estado: string;
  costo: number;
  deposito: string;
  ultima_modificacion: Date | null;
}

/** Entrada en el historial. */
export interface HistorialMovimiento {
  id: number;
  fecha: Date;
  accion: string;
  producto_nombre: string | null;
  detalles: string;
}

@Injectable()
export class StockService {
  private tipos: TipoProducto[] = [];
  private items: ItemIndividual[] = [];
  private historial: HistorialMovimiento[] = [];
  private nextTipoId = 1;
  private nextItemId = 1;
  private nextHistId = 1;

  /** Configuraciones: marcas, categorías y depósitos. */
  private config = {
    marcas: [] as string[],
    categorias: [] as string[],
    depositos: [] as string[],
  };

  /** Devuelve productos con filtros y sorting. */
  listarProductos(query: any) {
    let productos = this.tipos.map(p => {
      const asociados = this.items.filter(i => i.producto_id === p.id);
      const disp = asociados.filter(i => i.estado === 'Disponible').length;
      const ultima = asociados.reduce<Date | null>((acc, i) => {
        if (!i.ultima_modificacion) return acc;
        if (!acc || i.ultima_modificacion > acc) return i.ultima_modificacion;
        return acc;
      }, p.ultima_modificacion);
      return {
        id: p.id,
        sku: p.sku,
        nombre: p.nombre,
        marca: p.marca,
        categoria: p.categoria,
        precio_venta_sugerido: p.precio_venta_sugerido,
        cantidad_disponible: disp,
        ultima_modificacion: ultima,
      };
    });
    if (query.q) {
      const t = String(query.q).toLowerCase();
      productos = productos.filter(p =>
        `${p.sku} ${p.nombre} ${p.marca} ${p.categoria}`.toLowerCase().includes(t),
      );
    }
    if (query.marca) productos = productos.filter(p => p.marca === query.marca);
    if (query.categoria) productos = productos.filter(p => p.categoria === query.categoria);
    if (query.deposito) {
      productos = productos.filter(p =>
        this.items.some(i => i.producto_id === p.id && i.deposito === query.deposito),
      );
    }
    if (query.disponibles) productos = productos.filter(p => p.cantidad_disponible > 0);
    // Sorting flexible
    const by = query.sortBy || 'nombre';
    const order = query.sortOrder === 'desc' ? -1 : 1;
    productos.sort((a: any, b: any) => {
      let va = a[by];
      let vb = b[by];
      if (va === undefined || va === null) va = '';
      if (vb === undefined || vb === null) vb = '';
      if (typeof va === 'string') va = va.toLowerCase();
      if (typeof vb === 'string') vb = vb.toLowerCase();
      if (va < vb) return -1 * order;
      if (va > vb) return 1 * order;
      return 0;
    });
    return productos;
  }

  /** Busca un producto por SKU. */
  obtenerPorSku(sku: string) {
    const prod = this.tipos.find(p => p.sku === sku);
    if (!prod) throw new NotFoundException('Producto no encontrado');
    const disp = this.items.filter(i => i.producto_id === prod.id && i.estado === 'Disponible').length;
    return {
      id: prod.id,
      sku: prod.sku,
      nombre: prod.nombre,
      marca: prod.marca,
      categoria: prod.categoria,
      precio_venta_sugerido: prod.precio_venta_sugerido,
      cantidad_disponible: disp,
    };
  }

  /** Crea un nuevo producto. */
  crearProducto(payload: any) {
    if (!payload.nombre || !payload.sku) {
      throw new BadRequestException('Faltan campos');
    }
    if (this.tipos.some(p => p.sku === payload.sku)) {
      throw new BadRequestException('El SKU ya existe');
    }
    const prod: TipoProducto = {
      id: this.nextTipoId++,
      sku: payload.sku,
      nombre: payload.nombre,
      marca: payload.marca || '',
      categoria: payload.categoria || '',
      precio_venta_sugerido: payload.precio_venta_sugerido ?? 0,
      ultima_modificacion: new Date(),
    };
    this.tipos.push(prod);
    this.historial.push({
      id: this.nextHistId++,
      fecha: new Date(),
      accion: 'IN',
      producto_nombre: prod.nombre,
      detalles: `Alta de producto SKU ${prod.sku}`,
    });
    return prod;
  }

  /** Actualiza un producto. */
  actualizarProducto(id: number, payload: any) {
    const prod = this.tipos.find(p => p.id === id);
    if (!prod) throw new NotFoundException('Producto no encontrado');
    if (payload.nombre !== undefined) prod.nombre = payload.nombre;
    if (payload.sku !== undefined) prod.sku = payload.sku;
    if (payload.marca !== undefined) prod.marca = payload.marca;
    if (payload.categoria !== undefined) prod.categoria = payload.categoria;
    if (payload.precio_venta_sugerido !== undefined) {
      prod.precio_venta_sugerido = payload.precio_venta_sugerido;
    }
    prod.ultima_modificacion = new Date();
    this.historial.push({
      id: this.nextHistId++,
      fecha: new Date(),
      accion: 'UP',
      producto_nombre: prod.nombre,
      detalles: `Modificación de producto ID ${id}`,
    });
    return prod;
  }

  /** Elimina un producto y sus items. */
  eliminarProducto(id: number) {
    const idx = this.tipos.findIndex(p => p.id === id);
    if (idx === -1) throw new NotFoundException('Producto no encontrado');
    const prod = this.tipos.splice(idx, 1)[0];
    this.items = this.items.filter(i => i.producto_id !== id);
    this.historial.push({
      id: this.nextHistId++,
      fecha: new Date(),
      accion: 'DEL',
      producto_nombre: prod.nombre,
      detalles: `Baja del producto ID ${id}`,
    });
    return { ok: true };
  }

  /** Devuelve items de un producto. */
  listarItemsDeProducto(prodId: number) {
    return this.items
      .filter(i => i.producto_id === prodId)
      .map(i => ({ ...i }));
  }

  /** Devuelve item por serial_number. */
  buscarItemPorSerial(sn: string) {
    const it = this.items.find(i => i.serial_number === sn);
    if (!it) throw new NotFoundException('Item no encontrado');
    return it;
  }

  /** Crea varios ítems. */
  crearItems(payload: { producto_id: number; serial_numbers: string[]; costo?: number; deposito?: string }) {
    const prod = this.tipos.find(p => p.id === payload.producto_id);
    if (!prod) throw new NotFoundException('Producto no encontrado');
    let cont = 0;
    payload.serial_numbers.forEach(sn => {
      if (this.items.some(i => i.serial_number === sn)) return;
      const itm: ItemIndividual = {
        id: this.nextItemId++,
        producto_id: prod.id,
        serial_number: sn,
        estado: 'Disponible',
        costo: payload.costo ?? 0,
        deposito: payload.deposito ?? '',
        ultima_modificacion: new Date(),
      };
      this.items.push(itm);
      cont++;
      this.historial.push({
        id: this.nextHistId++,
        fecha: new Date(),
        accion: 'IN',
        producto_nombre: prod.nombre,
        detalles: `Ingreso SN ${sn} a depósito ${itm.deposito || 'general'}`,
      });
    });
    return { items: cont };
  }

  /** Actualiza un ítem. */
  actualizarItem(id: number, payload: any) {
    const itm = this.items.find(i => i.id === id);
    if (!itm) throw new NotFoundException('Item no encontrado');
    const changes: string[] = [];
    if (payload.estado && payload.estado !== itm.estado) {
      changes.push(`estado: ${itm.estado}→${payload.estado}`);
      itm.estado = payload.estado;
    }
    if (payload.deposito !== undefined && payload.deposito !== itm.deposito) {
      changes.push(`depósito: ${itm.deposito || '-'}→${payload.deposito || '-'}`);
      itm.deposito = payload.deposito;
    }
    itm.ultima_modificacion = new Date();
    const prod = this.tipos.find(p => p.id === itm.producto_id);
    this.historial.push({
      id: this.nextHistId++,
      fecha: new Date(),
      accion: 'UP',
      producto_nombre: prod?.nombre || null,
      detalles: `Modificación de item SN ${itm.serial_number} (${changes.join(', ')})`,
    });
    return itm;
  }

  /** Elimina un ítem. */
  eliminarItem(id: number) {
    const idx = this.items.findIndex(i => i.id === id);
    if (idx === -1) throw new NotFoundException('Item no encontrado');
    const it = this.items.splice(idx, 1)[0];
    const prod = this.tipos.find(p => p.id === it.producto_id);
    this.historial.push({
      id: this.nextHistId++,
      fecha: new Date(),
      accion: 'DEL',
      producto_nombre: prod?.nombre || null,
      detalles: `Baja de item SN ${it.serial_number}`,
    });
    return { ok: true };
  }

  /** Egreso rápido de múltiples SN: sólo cambia el estado a Vendido para ítems disponibles. */
  egresoItems(serials: string[], motivo = 'VENTA') {
    let egresados = 0;
    serials.forEach(sn => {
      const itm = this.items.find(i => i.serial_number === sn);
      if (itm && itm.estado === 'Disponible') {
        itm.estado = 'Vendido';
        itm.ultima_modificacion = new Date();
        const prod = this.tipos.find(p => p.id === itm.producto_id);
        egresados++;
        this.historial.push({
          id: this.nextHistId++,
          fecha: new Date(),
          accion: 'OUT',
          producto_nombre: prod?.nombre || null,
          detalles: `Egreso (${motivo}) SN ${sn}`,
        });
      }
    });
    return { items: egresados };
  }

  /** Devuelve historial completo. */
  historialCompleto() {
    return this.historial
      .map(h => ({
        id: h.id,
        fecha: h.fecha,
        accion: h.accion,
        producto_nombre: h.producto_nombre,
        detalles: h.detalles,
      }))
      .sort((a, b) => b.id - a.id); // más reciente primero
  }

  // ===== Config =====
  listarConfig(tipo: 'marcas' | 'categorias' | 'depositos') {
    return this.config[tipo].slice();
  }

  agregarConfig(tipo: 'marcas' | 'categorias' | 'depositos', nombre: string) {
    if (!nombre) throw new BadRequestException('Valor vacío');
    if (!this.config[tipo].includes(nombre)) this.config[tipo].push(nombre);
    return this.listarConfig(tipo);
  }

  /** Devuelve el siguiente correlativo para SKU basado en categoría y marca. */
  getNextSku(categoria: string, marca: string) {
    const base = this.generarBaseSku(categoria, marca);
    const max = this.tipos
      .filter(p => p.sku.startsWith(base))
      .map(p => parseInt(p.sku.slice(base.length)) || 0)
      .reduce((a, b) => Math.max(a, b), 0);
    return max + 1;
  }

  private generarBaseSku(categoria: string, marca: string) {
    const clean = (s: string, n: number) =>
      (s || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-zA-Z]/g, '')
        .toUpperCase()
        .slice(0, n)
        .padEnd(n, 'X');
    const cat4 = clean(categoria, 4);
    const mar3 = clean(marca, 3);
    return `${cat4}${mar3}`;
  }

  /** Genera un SKU completo dado un correlativo. */
  generarSku(categoria: string, marca: string, correlativo: number) {
    const base = this.generarBaseSku(categoria, marca);
    return `${base}${String(correlativo).padStart(4, '0')}`;
  }

  // ===== Impresión de etiquetas =====
  /** Retorna HTML con una etiqueta por cada SN de un producto. */
  imprimirEtiquetasProducto(prodId: number) {
    const prod = this.tipos.find(p => p.id === prodId);
    if (!prod) throw new NotFoundException('Producto no encontrado');
    const items = this.items.filter(i => i.producto_id === prodId);
    const etiquetas = items.map(i => this.etiquetaHtml(prod.sku, i.serial_number)).join('');
    return this.wrapEtiquetaPage(etiquetas);
  }

  /** Retorna HTML con una etiqueta del item. */
  imprimirEtiquetaItem(itemId: number) {
    const itm = this.items.find(i => i.id === itemId);
    if (!itm) throw new NotFoundException('Item no encontrado');
    const prod = this.tipos.find(p => p.id === itm.producto_id);
    if (!prod) throw new NotFoundException('Producto no encontrado');
    const etiquetas = this.etiquetaHtml(prod.sku, itm.serial_number);
    return this.wrapEtiquetaPage(etiquetas);
  }

  private wrapEtiquetaPage(content: string) {
    return `
<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<title>Etiquetas</title>
<style>
  body { font-family: Arial, sans-serif; margin: 0; padding: 0; }
  .etiqueta {
    width: 48mm;
    height: 23mm;
    text-align: center;
    display: flex;
    flex-direction: column;
    justify-content: space-around;
    align-items: center;
    page-break-after: always;
    font-size: 8pt;
  }
  .etiqueta:last-child { page-break-after: avoid; }
  img { max-width: 100%; height: auto; }
</style>
</head>
<body>
${content}
</body>
</html>`;
  }

  /** Devuelve HTML de una etiqueta (SKU y SN). */
  private etiquetaHtml(sku: string, sn: string) {
    // Uso de servicio externo para código de barras CODE128.
    const skuSvg = `<img src="https://barcode.tec-it.com/barcode.ashx?data=${encodeURIComponent(
      sku,
    )}&code=Code128&dpi=96"/>`;
    const snSvg = `<img src="https://barcode.tec-it.com/barcode.ashx?data=${encodeURIComponent(
      sn,
    )}&code=Code128&dpi=96"/>`;
    return `<div class="etiqueta">
      ${skuSvg}
      ${snSvg}
    </div>`;
  }
}
