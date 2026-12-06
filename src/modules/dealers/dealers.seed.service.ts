import { Injectable, Logger, OnApplicationBootstrap } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { InjectRepository } from "@nestjs/typeorm";
import { hash } from "bcryptjs";
import { Repository } from "typeorm";
import { Dealer, type DealerStatus } from "./entities/dealer.entity.js";

interface DealerSeed {
  companyName: string;
  vatNumber: string;
  contactPerson: string;
  email: string;
  telephone: string;
  country: string;
  billingAddress: string;
  shopDescription: string;
  status: DealerStatus;
}

const SEED_DEALERS: DealerSeed[] = [
  {
    companyName: "Sharma Footwear",
    vatNumber: "27AABCS1429B1ZX",
    contactPerson: "Rahul Sharma",
    email: "rahul@sharmafootwear.in",
    telephone: "+91 98100 12345",
    country: "India",
    billingAddress: "12 Connaught Place, New Delhi 110001",
    shopDescription:
      "Family footwear retailer in central Delhi with three stores and a focus on comfortable leather shoes.",
    status: "pending",
  },
  {
    companyName: "Mumbai Sole House",
    vatNumber: "27AABCM1234B1Z5",
    contactPerson: "Priya Menon",
    email: "priya@mumbaisolehouse.in",
    telephone: "+91 98200 23456",
    country: "India",
    billingAddress: "45 Linking Road, Bandra West, Mumbai 400050",
    shopDescription:
      "Premium multi-brand shoe store in Bandra serving a loyal local clientele.",
    status: "pending",
  },
  {
    companyName: "Bengaluru Boot Works",
    vatNumber: "29AABCB5678C1Z2",
    contactPerson: "Arjun Patel",
    email: "arjun@bengalurubootworks.in",
    telephone: "+91 99000 34567",
    country: "India",
    billingAddress: "18 Indiranagar 100 Feet Road, Bengaluru 560038",
    shopDescription:
      "Boots and leather footwear specialist with two stores across Bengaluru.",
    status: "pending",
  },
  {
    companyName: "Chennai Shoe Mart",
    vatNumber: "33AABCC9012D1Z8",
    contactPerson: "Ananya Iyer",
    email: "ananya@chennaishoemart.in",
    telephone: "+91 98400 45678",
    country: "India",
    billingAddress: "7 Anna Salai, Chennai 600002",
    shopDescription:
      "Established shoe mart serving Chennai since 1998, with a strong formal footwear range.",
    status: "approved",
  },
  {
    companyName: "Jaipur Calzature",
    vatNumber: "08AABCJ3456E1Z4",
    contactPerson: "Vikram Singh",
    email: "vikram@jaipurcalzature.in",
    telephone: "+91 98290 56789",
    country: "India",
    billingAddress: "22 MI Road, Jaipur 302001",
    shopDescription:
      "Heritage footwear retailer in Jaipur combining classic styles with seasonal collections.",
    status: "approved",
  },
  {
    companyName: "Kolkata Step Studio",
    vatNumber: "19AABCK7890F1Z6",
    contactPerson: "Neha Kapoor",
    email: "neha@kolkatastepstudio.in",
    telephone: "+91 98300 67890",
    country: "India",
    billingAddress: "5 Park Street, Kolkata 700016",
    shopDescription:
      "Contemporary footwear studio in Park Street with a curated fashion assortment.",
    status: "rejected",
  },
  {
    companyName: "Pune Shoe Gallery",
    vatNumber: "27AABCP2345G1Z9",
    contactPerson: "Rohan Das",
    email: "rohan@puneshoegallery.in",
    telephone: "+91 98220 78901",
    country: "India",
    billingAddress: "11 FC Road, Pune 411004",
    shopDescription:
      "Shoe gallery with a focus on comfort and everyday footwear for families.",
    status: "rejected",
  },
  {
    companyName: "Ahmedabad Leather Co.",
    vatNumber: "24AABCA6789H1Z3",
    contactPerson: "Kavya Nair",
    email: "kavya@ahmedabadleather.in",
    telephone: "+91 98790 89012",
    country: "India",
    billingAddress: "3 CG Road, Ahmedabad 380009",
    shopDescription:
      "Leather footwear wholesaler and retailer with a growing multi-city presence.",
    status: "pending",
  },
];

@Injectable()
export class DealersSeedService implements OnApplicationBootstrap {
  private readonly logger = new Logger(DealersSeedService.name);

  constructor(
    @InjectRepository(Dealer)
    private readonly dealersRepository: Repository<Dealer>,
    private readonly configService: ConfigService,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    if (this.configService.get<string>("SEED_DEALERS") !== "true") {
      return;
    }

    const existingCount = await this.dealersRepository.count();

    if (existingCount > 0) {
      this.logger.log(
        `Dealers already present (${existingCount}); skipping dealer seed.`,
      );
      return;
    }

    const approvedPasswordHash = await hash("dealer12345", 12);

    const dealers = SEED_DEALERS.map((seed) =>
      this.dealersRepository.create({
        ...seed,
        reviewedAt: seed.status === "pending" ? null : new Date(),
        emailVerified: seed.status === "approved",
        passwordHash:
          seed.status === "approved" ? approvedPasswordHash : null,
      }),
    );

    await this.dealersRepository.save(dealers);
    this.logger.log(
      `Seeded ${dealers.length} dealer applications. Approved dealers can sign in with the seed password.`,
    );
  }
}
