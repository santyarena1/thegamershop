import { Injectable } from '@nestjs/common';

interface PCItem {
  sku: string;
  nombre: string;
  precio: number;
}

interface PCBuild {
  id: number;
  nombre: string;
  etiquetas: string[];
  programas: string[];
  componentes: PCItem[];
  precioTotal: number;
}

@Injectable()
export class PcpredeterminadasService {
  private pcs: PCBuild[] = [];
  private contador = 1;

  listar() {
    return this.pcs;
  }

  obtener(id: number) {
    return this.pcs.find((pc) => pc.id === id);
  }

  crear(data: any) {
    const componentes: PCItem[] = data.componentes || [];
    const precioTotal = componentes.reduce((acc, c) => acc + c.precio, 0);
    const pc: PCBuild = {
      id: this.contador++,
      nombre: data.nombre || 'PC sin nombre',
      etiquetas: data.etiquetas || [],
      programas: data.programas || [],
      componentes,
      precioTotal,
    };
    this.pcs.push(pc);
    return pc;
  }
}