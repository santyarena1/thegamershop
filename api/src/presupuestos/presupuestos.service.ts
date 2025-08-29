import { Injectable } from '@nestjs/common';

interface PresupuestoItem {
  componente: string;
  cantidad: number;
  costo: number;
  markup: number;
  iva: number; // porcentaje en decimal (0.105 o 0.21)
}

interface Presupuesto {
  id: number;
  cliente: string;
  fechaEmision: string;
  fechaValidez: string;
  descuento: number;
  items: PresupuestoItem[];
  subtotal: number;
  ivaTotal: number;
  total: number;
}

@Injectable()
export class PresupuestosService {
  private presupuestos: Presupuesto[] = [];
  private contador = 1;

  listar() {
    return this.presupuestos;
  }

  obtener(id: number) {
    return this.presupuestos.find((p) => p.id === id);
  }

  crear(data: any) {
    const items: PresupuestoItem[] = data.items || [];
    let subtotal = 0;
    let ivaTotal = 0;
    items.forEach((item) => {
      const precioVenta = item.costo * item.markup;
      const subtotalItem = precioVenta * item.cantidad;
      const ivaItem = subtotalItem * item.iva;
      subtotal += subtotalItem;
      ivaTotal += ivaItem;
    });
    const total = subtotal + ivaTotal - (data.descuento || 0);
    const presupuesto: Presupuesto = {
      id: this.contador++,
      cliente: data.cliente || 'Sin nombre',
      fechaEmision: data.fechaEmision || new Date().toISOString().substring(0, 10),
      fechaValidez: data.fechaValidez || new Date().toISOString().substring(0, 10),
      descuento: data.descuento || 0,
      items,
      subtotal,
      ivaTotal,
      total,
    };
    this.presupuestos.push(presupuesto);
    return presupuesto;
  }
}