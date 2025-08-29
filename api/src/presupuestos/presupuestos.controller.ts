import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { PresupuestosService } from './presupuestos.service';

@Controller('presupuestos')
export class PresupuestosController {
  constructor(private readonly presupuestosService: PresupuestosService) {}

  @Get()
  listar() {
    return this.presupuestosService.listar();
  }

  @Get(':id')
  obtener(@Param('id') id: string) {
    return this.presupuestosService.obtener(+id);
  }

  @Post()
  crear(@Body() data: any) {
    // data debe incluir cliente, items (array), descuento, etc.
    return this.presupuestosService.crear(data);
  }
}