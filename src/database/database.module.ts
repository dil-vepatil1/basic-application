import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ConfigModule, ConfigService } from '@nestjs/config';

@Module({
    imports: [
        ConfigModule,
        TypeOrmModule.forRootAsync({
            imports: [ConfigModule],
            inject: [ConfigService],
            useFactory: (config: ConfigService) => {
                console.log('Database config:', {
                    host: config.get<string>('DB_HOST'),
                    port: config.get<string>('DB_PORT'),
                    username: config.get<string>('DB_USER'),
                    database: config.get<string>('DB_NAME')
                });
                return {
                    type: 'mysql',
                    host: config.get<string>('DB_HOST') ?? 'localhost',
                    port: parseInt(config.get<string>('DB_PORT') ?? '3306', 10),
                    username: config.get<string>('DB_USER'),
                    password: config.get<string>('DB_PASSWORD'),
                    database: config.get<string>('DB_NAME'),
                    autoLoadEntities: true,
                    synchronize: true,
                };
            },
        }),
    ],
})
export class DatabaseModule {}
