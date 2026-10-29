import { PartialType } from '@nestjs/swagger';
import { CreatePriceReportDto } from './create-price-report.dto';

export class UpdatePriceReportDto extends PartialType(CreatePriceReportDto) {}
