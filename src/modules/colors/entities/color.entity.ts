import { Column, Entity, PrimaryGeneratedColumn } from "typeorm";
import { StatusEnum } from "../../../common/enums/StatusEnum.js";

@Entity('colors')
export class Color {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({
        type: 'varchar',
        length: 50,
    })
    name: string;

    @Column({
        type: 'varchar',
        length: 7,
    })
    hexCode: string;

    @Column({
        type: 'enum',
        enum: StatusEnum,
        default: StatusEnum.ACTIVE,
    })
    status: StatusEnum;
}
