import { Controller, Get, Query } from '@nestjs/common';
import { SimuladorService } from './simulador.service';

@Controller('simulador')
export class SimuladorController {
  constructor(private readonly simuladorService: SimuladorService) {}

  @Get('planes')
  obtenerPlanes(@Query('precio') precio: string) {
    const valor = parseFloat(precio);
    return this.simuladorService.calcularPlanes(isNaN(valor) ? 0 : valor);
  }
}