import { Column, Entity, PrimaryGeneratedColumn } from "typeorm";

@Entity('materials')
export class Material {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({
        type: 'varchar',
        length: 50,
    })
    name: string;
}
