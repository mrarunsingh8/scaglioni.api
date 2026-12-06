import { Column, Entity, PrimaryGeneratedColumn } from "typeorm";
import { StatusEnum } from "../../../common/enums/StatusEnum.js";

@Entity('sizes')
export class Size {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({
        type: 'varchar',
        length: 50,
    })
    name: string;

    @Column({
        type: 'enum',
        enum: StatusEnum,
        default: StatusEnum.ACTIVE
    })
    status: StatusEnum;
}
