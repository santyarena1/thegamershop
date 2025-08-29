import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { PcpredeterminadasService } from './pcpredeterminadas.service';

@Controller('pcpredeterminadas')
export class PcpredeterminadasController {
  constructor(private readonly pcService: PcpredeterminadasService) {}

  @Get()
  listar() {
    return this.pcService.listar();
  }

  @Get(':id')
  obtener(@Param('id') id: string) {
    return this.pcService.obtener(+id);
  }

  @Post()
  crear(@Body() data: any) {
    return this.pcService.crear(data);
  }
}