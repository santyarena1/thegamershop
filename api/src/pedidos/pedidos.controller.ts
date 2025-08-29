import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { PedidosService } from './pedidos.service';

@Controller('pedidos')
export class PedidosController {
  constructor(private readonly pedidosService: PedidosService) {}

  @Get()
  listar() {
    return this.pedidosService.listar();
  }

  @Get(':id')
  obtener(@Param('id') id: string) {
    return this.pedidosService.obtener(+id);
  }

  @Post()
  crear(@Body() data: any) {
    return this.pedidosService.crear(data);
  }
}