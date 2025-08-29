import { Injectable } from '@nestjs/common';

interface Pago {
  metodo: string;
  monto: number;
  moneda?: string;
  tipoCambio?: number;
}

interface PedidoItem {
  sku: string;
  nombre: string;
  cantidad: number;
  precio: number;
}

interface Pedido {
  id: number;
  cliente: {
    nombre: string;
    dni?: string;
    telefono?: string;
    email?: string;
    direccion?: string;
  };
  fecha: string;
  vendedor: string;
  origen: string;
  tipoFactura: string;
  envio: string;
  costoEnvio: number;
  observaciones: string;
  items: PedidoItem[];
  pagos: Pago[];
  total: number;
  pagado: number;
  saldo: number;
}

@Injectable()
export class PedidosService {
  private pedidos: Pedido[] = [];
  private contador = 1;

  listar() {
    return this.pedidos;
  }

  obtener(id: number) {
    return this.pedidos.find((p) => p.id === id);
  }

  crear(data: any) {
    const items: PedidoItem[] = data.items || [];
    let total = 0;
    items.forEach((i) => {
      total += i.precio * i.cantidad;
    });
    const pagos: Pago[] = data.pagos || [];
    let pagado = 0;
    pagos.forEach((p) => {
      if (p.moneda && p.moneda !== 'ARS' && p.tipoCambio) {
        pagado += p.monto * p.tipoCambio;
      } else {
        pagado += p.monto;
      }
    });
    const saldo = total - pagado;
    const pedido: Pedido = {
      id: this.contador++,
      cliente: data.cliente,
      fecha: data.fecha || new Date().toISOString().substring(0, 10),
      vendedor: data.vendedor || '',
      origen: data.origen || '',
      tipoFactura: data.tipoFactura || 'A',
      envio: data.envio || 'Retiro',
      costoEnvio: data.costoEnvio || 0,
      observaciones: data.observaciones || '',
      items,
      pagos,
      total,
      pagado,
      saldo,
    };
    this.pedidos.push(pedido);
    return pedido;
  }
}