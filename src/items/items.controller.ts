import { Controller, Get, Post, Body, Patch, Param, Delete, ParseIntPipe, UseInterceptors, UploadedFile, Req, Res, BadRequestException } from '@nestjs/common';
import { ItemsService } from './items.service';
import { CreateItemDto } from './dto/create-item.dto';
import { UpdateItemDto } from './dto/update-item.dto';
import { FileInterceptor } from '@nestjs/platform-express';
import { FileUploadService } from './file-upload.service';
import type { Express } from 'express';
import { Request, Response } from 'express';

@Controller('items')
export class ItemsController {
  constructor(
    private readonly itemsService: ItemsService,
    private readonly fileUploadService: FileUploadService
  ) {}

  @Post()
  async create(@Body() createItemDto: CreateItemDto) {
    return this.itemsService.create(createItemDto);
  }

  @Get()
  async findAll() {
    return this.itemsService.findAll();
  }


  @Get('count')
  async getCount() {
    return { count: await this.itemsService.count() };
  }


  @Get(':id')
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.itemsService.findOne(id);
  }

  @Patch(':id')
  async update(@Param('id', ParseIntPipe) id: number, @Body() updateItemDto: UpdateItemDto) {
    return this.itemsService.update(id, updateItemDto);
  }

  @Delete(':id')
  async remove(@Param('id', ParseIntPipe) id: number) {
    return this.itemsService.remove(id);
  }

  @Post('fileUpload')
  @UseInterceptors(FileInterceptor('file', { dest: 'uploads/' }))
  async uploadFile(@UploadedFile() file: Express.Multer.File) {
    return this.itemsService.handleFileUpload(file);
  }


  @Post('upload-buffered')
  async uploadFileBuffered(@Req() request: Request, @Res() response: Response) {
    try {
 
      if (!request.headers['content-type']?.includes('multipart/form-data')) {
        throw new BadRequestException('Expected multipart/form-data');
      }

      const uploadedFiles = await this.fileUploadService.handleBufferedUpload(request);
      
      response.status(201).json({
        message: 'Files uploaded successfully',
        files: uploadedFiles
      });
    } catch (error) {
      response.status(400).json({
        error: error.message || 'Upload failed'
      });
    }
  }
}
