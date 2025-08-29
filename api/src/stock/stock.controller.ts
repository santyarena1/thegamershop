import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Query,
  Body,
  Param,
  Res,
} from '@nestjs/common';
import { Response } from 'express';
import { StockService } from './stock.service';

@Controller('stock')
export class StockController {
  constructor(private readonly service: StockService) {}

  @Get('productos')
  listar(@Query() query: any) {
    return this.service.listarProductos(query);
  }

  @Get('sku/:sku')
  porSku(@Param('sku') sku: string) {
    return this.service.obtenerPorSku(sku);
  }

  @Post('productos')
  crear(@Body() body: any) {
    return this.service.crearProducto(body);
  }

  @Patch('productos/:id')
  actualizar(@Param('id') id: string, @Body() body: any) {
    return this.service.actualizarProducto(parseInt(id, 10), body);
  }

  @Delete('productos/:id')
  eliminar(@Param('id') id: string) {
    return this.service.eliminarProducto(parseInt(id, 10));
  }

  @Get('productos/:id/items')
  itemsDeProducto(@Param('id') id: string) {
    return this.service.listarItemsDeProducto(parseInt(id, 10));
  }

  @Post('items')
  crearItem(@Body() body: any) {
    return this.service.crearItems(body);
  }

  @Patch('items/:id')
  actualizarItem(@Param('id') id: string, @Body() body: any) {
    return this.service.actualizarItem(parseInt(id, 10), body);
  }

  @Delete('items/:id')
  eliminarItem(@Param('id') id: string) {
    return this.service.eliminarItem(parseInt(id, 10));
  }

  /** Busca item por SN (para validar egreso o informar estado). */
  @Get('items/sn/:sn')
  buscarPorSn(@Param('sn') sn: string) {
    return this.service.buscarItemPorSerial(sn);
  }

  /** Egreso rápido de varios seriales. */
  @Post('items/salida')
  egresar(@Body() body: { serial_numbers: string[]; motivo?: string }) {
    return this.service.egresoItems(body.serial_numbers, body.motivo);
  }

  /** Historial completo. */
  @Get('historial')
  historial() {
    return this.service.historialCompleto();
  }

  /** Config lists. */
  @Get('marcas') marcas() {
    return this.service.listarConfig('marcas');
  }
  @Post('marcas') nuevaMarca(@Body('nombre') nombre: string) {
    return this.service.agregarConfig('marcas', nombre);
  }
  @Get('categorias') categorias() {
    return this.service.listarConfig('categorias');
  }
  @Post('categorias') nuevaCategoria(@Body('nombre') nombre: string) {
    return this.service.agregarConfig('categorias', nombre);
  }
  @Get('depositos') depositos() {
    return this.service.listarConfig('depositos');
  }
  @Post('depositos') nuevoDeposito(@Body('nombre') nombre: string) {
    return this.service.agregarConfig('depositos', nombre);
  }

  /** SKU next: devuelve { next: N } */
  @Get('sku/next')
  nextSku(@Query('categoria') cat: string, @Query('marca') mar: string) {
    const next = this.service.getNextSku(cat, mar);
    return { next };
  }

  /** Imprime etiquetas por producto (HTML). */
  @Get('productos/:id/imprimir_etiquetas')
  async imprimirEtiquetas(@Param('id') id: string, @Res() res: Response) {
    const html = this.service.imprimirEtiquetasProducto(parseInt(id, 10));
    res.header('Content-Type', 'text/html').send(html);
  }

  /** Imprime etiqueta de item (HTML). */
  @Get('items/:id/imprimir_etiqueta')
  async imprimirEtiqueta(@Param('id') id: string, @Res() res: Response) {
    const html = this.service.imprimirEtiquetaItem(parseInt(id, 10));
    res.header('Content-Type', 'text/html').send(html);
  }
}

