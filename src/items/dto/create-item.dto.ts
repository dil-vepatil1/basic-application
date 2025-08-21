import { IsString, IsOptional, IsBoolean, IsNumber, Length, Min } from 'class-validator';

export class CreateItemDto {
    @IsString()
    @Length(1, 100)
    name: string;

    @IsOptional()
    @IsString()
    @Length(0, 500)
    description?: string;

    @IsOptional()
    @IsNumber({ maxDecimalPlaces: 2 })
    @Min(0)
    price?: number;

    @IsOptional()
    @IsBoolean()
    isPublic?: boolean;
}
