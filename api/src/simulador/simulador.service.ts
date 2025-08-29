import { Injectable } from '@nestjs/common';

interface PlanFinanciacion {
  nombre: string;
  cuotas: number;
  porcentajeRecargo: number; // porcentaje adicional aplicado sobre el precio base
}

@Injectable()
export class SimuladorService {
  private planes: PlanFinanciacion[] = [
    { nombre: 'Mercado Pago 3 cuotas', cuotas: 3, porcentajeRecargo: 0.1 },
    { nombre: 'Mercado Pago 6 cuotas', cuotas: 6, porcentajeRecargo: 0.2 },
    { nombre: 'BBVA 6 sin interés', cuotas: 6, porcentajeRecargo: 0 },
  ];

  calcularPlanes(precioBase: number) {
    return this.planes.map((plan) => {
      const total = precioBase * (1 + plan.porcentajeRecargo);
      const cuota = plan.cuotas > 0 ? total / plan.cuotas : total;
      return {
        nombre: plan.nombre,
        cuotas: plan.cuotas,
        porcentajeRecargo: plan.porcentajeRecargo,
        total,
        cuota,
      };
    });
  }
}