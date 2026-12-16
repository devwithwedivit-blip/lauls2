export interface OptimizedImageVariant {
  src: string;
  width: number;
}

export interface OptimizedImageSources {
  avif?: OptimizedImageVariant[];
  webp: OptimizedImageVariant[];
}

export const OPTIMIZED_MEDIA: Record<string, OptimizedImageSources> = {
  "/assets/aistudio/Isometric_Industrial_Logistics_Complex_0759c874.png": {
    "avif": [
      {
        "src": "/assets/optimized/environment/Isometric_Industrial_Logistics_Complex_0759c874-w960-f74496667f.avif",
        "width": 960
      },
      {
        "src": "/assets/optimized/environment/Isometric_Industrial_Logistics_Complex_0759c874-w1280-b3ae2e8f5c.avif",
        "width": 1280
      },
      {
        "src": "/assets/optimized/environment/Isometric_Industrial_Logistics_Complex_0759c874-w1941-eb74d73841.avif",
        "width": 1941
      }
    ],
    "webp": [
      {
        "src": "/assets/optimized/environment/Isometric_Industrial_Logistics_Complex_0759c874-w960-51ecaf7ee9.webp",
        "width": 960
      },
      {
        "src": "/assets/optimized/environment/Isometric_Industrial_Logistics_Complex_0759c874-w1280-6c409a699a.webp",
        "width": 1280
      },
      {
        "src": "/assets/optimized/environment/Isometric_Industrial_Logistics_Complex_0759c874-w1941-6e32522b37.webp",
        "width": 1941
      }
    ]
  },
  "/assets/aistudio/part_2_e9305922.png": {
    "avif": [
      {
        "src": "/assets/optimized/environment/part_2_e9305922-w960-277fb0f298.avif",
        "width": 960
      },
      {
        "src": "/assets/optimized/environment/part_2_e9305922-w1920-adb4dca79d.avif",
        "width": 1920
      },
      {
        "src": "/assets/optimized/environment/part_2_e9305922-w3840-9d0aa74b2e.avif",
        "width": 3840
      },
      {
        "src": "/assets/optimized/environment/part_2_e9305922-w7420-07526ee7d2.avif",
        "width": 7420
      }
    ],
    "webp": [
      {
        "src": "/assets/optimized/environment/part_2_e9305922-w960-5e5088e50b.webp",
        "width": 960
      },
      {
        "src": "/assets/optimized/environment/part_2_e9305922-w1920-0389640448.webp",
        "width": 1920
      },
      {
        "src": "/assets/optimized/environment/part_2_e9305922-w3840-051e0cc120.webp",
        "width": 3840
      }
    ]
  },
  "/assets/ecosystem/ev-charging-station.png": {
    "webp": [
      {
        "src": "/assets/optimized/ecosystem/ev-charging-station-w480-73aa19af2f.webp",
        "width": 480
      },
      {
        "src": "/assets/optimized/ecosystem/ev-charging-station-w960-206f8dafb2.webp",
        "width": 960
      },
      {
        "src": "/assets/optimized/ecosystem/ev-charging-station-w1280-91e94bedf3.webp",
        "width": 1280
      }
    ]
  },
  "/assets/ecosystem/integrated-logistics.png": {
    "webp": [
      {
        "src": "/assets/optimized/ecosystem/integrated-logistics-w480-9643dcda98.webp",
        "width": 480
      },
      {
        "src": "/assets/optimized/ecosystem/integrated-logistics-w960-851faf58a2.webp",
        "width": 960
      },
      {
        "src": "/assets/optimized/ecosystem/integrated-logistics-w1280-20874c126e.webp",
        "width": 1280
      }
    ]
  },
  "/assets/ecosystem/material-handling.png": {
    "webp": [
      {
        "src": "/assets/optimized/ecosystem/material-handling-w480-a64c716d49.webp",
        "width": 480
      },
      {
        "src": "/assets/optimized/ecosystem/material-handling-w960-badfc3bb63.webp",
        "width": 960
      },
      {
        "src": "/assets/optimized/ecosystem/material-handling-w1280-a5732d0502.webp",
        "width": 1280
      }
    ]
  },
  "/assets/ecosystem/rail-logistics.png": {
    "webp": [
      {
        "src": "/assets/optimized/ecosystem/rail-logistics-w480-369240397f.webp",
        "width": 480
      },
      {
        "src": "/assets/optimized/ecosystem/rail-logistics-w960-7147b12212.webp",
        "width": 960
      },
      {
        "src": "/assets/optimized/ecosystem/rail-logistics-w1280-52a0d37553.webp",
        "width": 1280
      }
    ]
  },
  "/assets/ecosystem/road-freight.png": {
    "webp": [
      {
        "src": "/assets/optimized/ecosystem/road-freight-w480-dc819c3de1.webp",
        "width": 480
      },
      {
        "src": "/assets/optimized/ecosystem/road-freight-w960-00f271a312.webp",
        "width": 960
      },
      {
        "src": "/assets/optimized/ecosystem/road-freight-w1280-8dee2803bf.webp",
        "width": 1280
      }
    ]
  },
  "/assets/ecosystem/sea-freight.png": {
    "webp": [
      {
        "src": "/assets/optimized/ecosystem/sea-freight-w480-c1015e125a.webp",
        "width": 480
      },
      {
        "src": "/assets/optimized/ecosystem/sea-freight-w960-01529b32d3.webp",
        "width": 960
      },
      {
        "src": "/assets/optimized/ecosystem/sea-freight-w1280-bee1ada3ab.webp",
        "width": 1280
      }
    ]
  },
  "/assets/ecosystem/steel-coil-transport.png": {
    "webp": [
      {
        "src": "/assets/optimized/ecosystem/steel-coil-transport-w480-6c10d8b449.webp",
        "width": 480
      },
      {
        "src": "/assets/optimized/ecosystem/steel-coil-transport-w960-7f4d3684d3.webp",
        "width": 960
      },
      {
        "src": "/assets/optimized/ecosystem/steel-coil-transport-w1280-55ba6c3747.webp",
        "width": 1280
      }
    ]
  },
  "/assets/ecosystem/warehousing.png": {
    "webp": [
      {
        "src": "/assets/optimized/ecosystem/warehousing-w480-ba2043c779.webp",
        "width": 480
      },
      {
        "src": "/assets/optimized/ecosystem/warehousing-w960-421a2aa744.webp",
        "width": 960
      },
      {
        "src": "/assets/optimized/ecosystem/warehousing-w1280-ed8012b53a.webp",
        "width": 1280
      }
    ]
  },
  "/assets/lauls-catalog/dist-ev-fleet.jpg": {
    "avif": [
      {
        "src": "/assets/optimized/catalog/dist-ev-fleet-w360-022b9d859b.avif",
        "width": 360
      },
      {
        "src": "/assets/optimized/catalog/dist-ev-fleet-w720-819b457a0f.avif",
        "width": 720
      },
      {
        "src": "/assets/optimized/catalog/dist-ev-fleet-w1200-b6de261447.avif",
        "width": 1200
      }
    ],
    "webp": [
      {
        "src": "/assets/optimized/catalog/dist-ev-fleet-w360-1e911c89c9.webp",
        "width": 360
      },
      {
        "src": "/assets/optimized/catalog/dist-ev-fleet-w720-8fd6999cf0.webp",
        "width": 720
      },
      {
        "src": "/assets/optimized/catalog/dist-ev-fleet-w1200-7be937f0c9.webp",
        "width": 1200
      }
    ]
  },
  "/assets/lauls-catalog/dist-ferro-alloys.jpg": {
    "avif": [
      {
        "src": "/assets/optimized/catalog/dist-ferro-alloys-w360-d3e4e322cc.avif",
        "width": 360
      },
      {
        "src": "/assets/optimized/catalog/dist-ferro-alloys-w720-0acf69cd6f.avif",
        "width": 720
      },
      {
        "src": "/assets/optimized/catalog/dist-ferro-alloys-w1200-4f53aee44b.avif",
        "width": 1200
      }
    ],
    "webp": [
      {
        "src": "/assets/optimized/catalog/dist-ferro-alloys-w360-e9a0145a5f.webp",
        "width": 360
      },
      {
        "src": "/assets/optimized/catalog/dist-ferro-alloys-w720-e68884f8be.webp",
        "width": 720
      },
      {
        "src": "/assets/optimized/catalog/dist-ferro-alloys-w1200-9c317b669d.webp",
        "width": 1200
      }
    ]
  },
  "/assets/lauls-catalog/dist-precision-tubes.jpg": {
    "avif": [
      {
        "src": "/assets/optimized/catalog/dist-precision-tubes-w360-8c274d6cef.avif",
        "width": 360
      },
      {
        "src": "/assets/optimized/catalog/dist-precision-tubes-w720-08f2f17104.avif",
        "width": 720
      },
      {
        "src": "/assets/optimized/catalog/dist-precision-tubes-w1200-6be7e13003.avif",
        "width": 1200
      }
    ],
    "webp": [
      {
        "src": "/assets/optimized/catalog/dist-precision-tubes-w360-ce8482022a.webp",
        "width": 360
      },
      {
        "src": "/assets/optimized/catalog/dist-precision-tubes-w720-613296b146.webp",
        "width": 720
      },
      {
        "src": "/assets/optimized/catalog/dist-precision-tubes-w1200-066d883b0f.webp",
        "width": 1200
      }
    ]
  },
  "/assets/lauls-catalog/dist-quality-yard.jpg": {
    "avif": [
      {
        "src": "/assets/optimized/catalog/dist-quality-yard-w360-3f46221c11.avif",
        "width": 360
      },
      {
        "src": "/assets/optimized/catalog/dist-quality-yard-w720-ae6088955f.avif",
        "width": 720
      },
      {
        "src": "/assets/optimized/catalog/dist-quality-yard-w1200-e32e32a38d.avif",
        "width": 1200
      }
    ],
    "webp": [
      {
        "src": "/assets/optimized/catalog/dist-quality-yard-w360-c43aa25679.webp",
        "width": 360
      },
      {
        "src": "/assets/optimized/catalog/dist-quality-yard-w720-52e4ea7607.webp",
        "width": 720
      },
      {
        "src": "/assets/optimized/catalog/dist-quality-yard-w1200-8c3157fbf8.webp",
        "width": 1200
      }
    ]
  },
  "/assets/lauls-catalog/dist-steel-rounds.jpg": {
    "avif": [
      {
        "src": "/assets/optimized/catalog/dist-steel-rounds-w360-de5b28dd15.avif",
        "width": 360
      },
      {
        "src": "/assets/optimized/catalog/dist-steel-rounds-w720-832439bce5.avif",
        "width": 720
      },
      {
        "src": "/assets/optimized/catalog/dist-steel-rounds-w1200-e4093141a6.avif",
        "width": 1200
      }
    ],
    "webp": [
      {
        "src": "/assets/optimized/catalog/dist-steel-rounds-w360-ed6235af17.webp",
        "width": 360
      },
      {
        "src": "/assets/optimized/catalog/dist-steel-rounds-w720-131bf1be19.webp",
        "width": 720
      },
      {
        "src": "/assets/optimized/catalog/dist-steel-rounds-w1200-373ac79970.webp",
        "width": 1200
      }
    ]
  },
  "/assets/lauls-catalog/dist-stockyard-hub.jpg": {
    "avif": [
      {
        "src": "/assets/optimized/catalog/dist-stockyard-hub-w360-81ec634361.avif",
        "width": 360
      },
      {
        "src": "/assets/optimized/catalog/dist-stockyard-hub-w720-5e3412394e.avif",
        "width": 720
      },
      {
        "src": "/assets/optimized/catalog/dist-stockyard-hub-w1200-f76e63458d.avif",
        "width": 1200
      }
    ],
    "webp": [
      {
        "src": "/assets/optimized/catalog/dist-stockyard-hub-w360-b4cb36cc2e.webp",
        "width": 360
      },
      {
        "src": "/assets/optimized/catalog/dist-stockyard-hub-w720-09b50b6da9.webp",
        "width": 720
      },
      {
        "src": "/assets/optimized/catalog/dist-stockyard-hub-w1200-341566639e.webp",
        "width": 1200
      }
    ]
  },
  "/assets/lauls-catalog/dist-wire-rods.jpg": {
    "avif": [
      {
        "src": "/assets/optimized/catalog/dist-wire-rods-w360-5a6590a841.avif",
        "width": 360
      },
      {
        "src": "/assets/optimized/catalog/dist-wire-rods-w720-0dc1645ea8.avif",
        "width": 720
      },
      {
        "src": "/assets/optimized/catalog/dist-wire-rods-w1200-f7841fc4ad.avif",
        "width": 1200
      }
    ],
    "webp": [
      {
        "src": "/assets/optimized/catalog/dist-wire-rods-w360-2d575adc6d.webp",
        "width": 360
      },
      {
        "src": "/assets/optimized/catalog/dist-wire-rods-w720-e88516da0e.webp",
        "width": 720
      },
      {
        "src": "/assets/optimized/catalog/dist-wire-rods-w1200-7ace6b9c4d.webp",
        "width": 1200
      }
    ]
  },
  "/assets/lauls-catalog/prod-alloy-rounds.jpg": {
    "avif": [
      {
        "src": "/assets/optimized/catalog/prod-alloy-rounds-w360-4a25f2bcc5.avif",
        "width": 360
      },
      {
        "src": "/assets/optimized/catalog/prod-alloy-rounds-w720-51a3247830.avif",
        "width": 720
      },
      {
        "src": "/assets/optimized/catalog/prod-alloy-rounds-w1000-ddb053af27.avif",
        "width": 1000
      }
    ],
    "webp": [
      {
        "src": "/assets/optimized/catalog/prod-alloy-rounds-w360-63e2c28431.webp",
        "width": 360
      },
      {
        "src": "/assets/optimized/catalog/prod-alloy-rounds-w720-4acfd27415.webp",
        "width": 720
      },
      {
        "src": "/assets/optimized/catalog/prod-alloy-rounds-w1000-12e59b57ad.webp",
        "width": 1000
      }
    ]
  },
  "/assets/lauls-catalog/prod-alloy-wire-rods.jpg": {
    "avif": [
      {
        "src": "/assets/optimized/catalog/prod-alloy-wire-rods-w360-353b9f3a11.avif",
        "width": 360
      },
      {
        "src": "/assets/optimized/catalog/prod-alloy-wire-rods-w720-ea06ef5218.avif",
        "width": 720
      },
      {
        "src": "/assets/optimized/catalog/prod-alloy-wire-rods-w1000-66950a2602.avif",
        "width": 1000
      }
    ],
    "webp": [
      {
        "src": "/assets/optimized/catalog/prod-alloy-wire-rods-w360-939e504f78.webp",
        "width": 360
      },
      {
        "src": "/assets/optimized/catalog/prod-alloy-wire-rods-w720-4997613466.webp",
        "width": 720
      },
      {
        "src": "/assets/optimized/catalog/prod-alloy-wire-rods-w1000-3e2ee3fc1c.webp",
        "width": 1000
      }
    ]
  },
  "/assets/lauls-catalog/prod-erw-tubes.jpg": {
    "avif": [
      {
        "src": "/assets/optimized/catalog/prod-erw-tubes-w360-2fcd3e0b11.avif",
        "width": 360
      },
      {
        "src": "/assets/optimized/catalog/prod-erw-tubes-w720-1826a1ff87.avif",
        "width": 720
      },
      {
        "src": "/assets/optimized/catalog/prod-erw-tubes-w1000-c1e1a8a572.avif",
        "width": 1000
      }
    ],
    "webp": [
      {
        "src": "/assets/optimized/catalog/prod-erw-tubes-w360-b213a75179.webp",
        "width": 360
      },
      {
        "src": "/assets/optimized/catalog/prod-erw-tubes-w720-8477cf6696.webp",
        "width": 720
      },
      {
        "src": "/assets/optimized/catalog/prod-erw-tubes-w1000-aabcd20709.webp",
        "width": 1000
      }
    ]
  },
  "/assets/lauls-catalog/prod-ferro-chrome.jpg": {
    "avif": [
      {
        "src": "/assets/optimized/catalog/prod-ferro-chrome-w360-dfa0ee004e.avif",
        "width": 360
      },
      {
        "src": "/assets/optimized/catalog/prod-ferro-chrome-w720-45751be4f3.avif",
        "width": 720
      },
      {
        "src": "/assets/optimized/catalog/prod-ferro-chrome-w806-bf3292515f.avif",
        "width": 806
      }
    ],
    "webp": [
      {
        "src": "/assets/optimized/catalog/prod-ferro-chrome-w360-9809707439.webp",
        "width": 360
      },
      {
        "src": "/assets/optimized/catalog/prod-ferro-chrome-w720-1130487b5a.webp",
        "width": 720
      },
      {
        "src": "/assets/optimized/catalog/prod-ferro-chrome-w806-71a7a1cfeb.webp",
        "width": 806
      }
    ]
  },
  "/assets/lauls-catalog/prod-ferro-manganese.jpg": {
    "avif": [
      {
        "src": "/assets/optimized/catalog/prod-ferro-manganese-w360-ffc30f296f.avif",
        "width": 360
      },
      {
        "src": "/assets/optimized/catalog/prod-ferro-manganese-w720-51f957c37d.avif",
        "width": 720
      },
      {
        "src": "/assets/optimized/catalog/prod-ferro-manganese-w806-99407de3ba.avif",
        "width": 806
      }
    ],
    "webp": [
      {
        "src": "/assets/optimized/catalog/prod-ferro-manganese-w360-130c96959c.webp",
        "width": 360
      },
      {
        "src": "/assets/optimized/catalog/prod-ferro-manganese-w720-c00b1370fe.webp",
        "width": 720
      },
      {
        "src": "/assets/optimized/catalog/prod-ferro-manganese-w806-3d8ae01fe9.webp",
        "width": 806
      }
    ]
  },
  "/assets/lauls-catalog/prod-ferro-silicon.jpg": {
    "avif": [
      {
        "src": "/assets/optimized/catalog/prod-ferro-silicon-w360-d8822def23.avif",
        "width": 360
      },
      {
        "src": "/assets/optimized/catalog/prod-ferro-silicon-w711-cef2684a17.avif",
        "width": 711
      },
      {
        "src": "/assets/optimized/catalog/prod-ferro-silicon-w711-cef2684a17.avif",
        "width": 711
      }
    ],
    "webp": [
      {
        "src": "/assets/optimized/catalog/prod-ferro-silicon-w360-4a13f08bd3.webp",
        "width": 360
      },
      {
        "src": "/assets/optimized/catalog/prod-ferro-silicon-w711-18a66052dc.webp",
        "width": 711
      },
      {
        "src": "/assets/optimized/catalog/prod-ferro-silicon-w711-18a66052dc.webp",
        "width": 711
      }
    ]
  },
  "/assets/lauls-catalog/prod-hollow-sections.jpg": {
    "avif": [
      {
        "src": "/assets/optimized/catalog/prod-hollow-sections-w360-53d67591a9.avif",
        "width": 360
      },
      {
        "src": "/assets/optimized/catalog/prod-hollow-sections-w553-c0834b0d61.avif",
        "width": 553
      },
      {
        "src": "/assets/optimized/catalog/prod-hollow-sections-w553-c0834b0d61.avif",
        "width": 553
      }
    ],
    "webp": [
      {
        "src": "/assets/optimized/catalog/prod-hollow-sections-w360-5e37b432ff.webp",
        "width": 360
      },
      {
        "src": "/assets/optimized/catalog/prod-hollow-sections-w553-4476564ac6.webp",
        "width": 553
      },
      {
        "src": "/assets/optimized/catalog/prod-hollow-sections-w553-4476564ac6.webp",
        "width": 553
      }
    ]
  },
  "/assets/lauls-catalog/prod-mild-rounds.jpg": {
    "avif": [
      {
        "src": "/assets/optimized/catalog/prod-mild-rounds-w360-b39461c325.avif",
        "width": 360
      },
      {
        "src": "/assets/optimized/catalog/prod-mild-rounds-w635-7df6751c98.avif",
        "width": 635
      },
      {
        "src": "/assets/optimized/catalog/prod-mild-rounds-w635-7df6751c98.avif",
        "width": 635
      }
    ],
    "webp": [
      {
        "src": "/assets/optimized/catalog/prod-mild-rounds-w360-48994f1c1c.webp",
        "width": 360
      },
      {
        "src": "/assets/optimized/catalog/prod-mild-rounds-w635-b484109e42.webp",
        "width": 635
      },
      {
        "src": "/assets/optimized/catalog/prod-mild-rounds-w635-b484109e42.webp",
        "width": 635
      }
    ]
  },
  "/assets/lauls-catalog/prod-mild-wire-rods.jpg": {
    "avif": [
      {
        "src": "/assets/optimized/catalog/prod-mild-wire-rods-w360-da274e851b.avif",
        "width": 360
      },
      {
        "src": "/assets/optimized/catalog/prod-mild-wire-rods-w720-f4aefe78de.avif",
        "width": 720
      },
      {
        "src": "/assets/optimized/catalog/prod-mild-wire-rods-w1000-4eb0dbf05a.avif",
        "width": 1000
      }
    ],
    "webp": [
      {
        "src": "/assets/optimized/catalog/prod-mild-wire-rods-w360-4733b9a08a.webp",
        "width": 360
      },
      {
        "src": "/assets/optimized/catalog/prod-mild-wire-rods-w720-becfc59d05.webp",
        "width": 720
      },
      {
        "src": "/assets/optimized/catalog/prod-mild-wire-rods-w1000-673abe1d47.webp",
        "width": 1000
      }
    ]
  },
  "/assets/lauls-catalog/prod-silico-manganese.jpg": {
    "avif": [
      {
        "src": "/assets/optimized/catalog/prod-silico-manganese-w360-a1492edab3.avif",
        "width": 360
      },
      {
        "src": "/assets/optimized/catalog/prod-silico-manganese-w720-7d39ff0484.avif",
        "width": 720
      },
      {
        "src": "/assets/optimized/catalog/prod-silico-manganese-w1000-8eaefe3499.avif",
        "width": 1000
      }
    ],
    "webp": [
      {
        "src": "/assets/optimized/catalog/prod-silico-manganese-w360-ac7ddd83f6.webp",
        "width": 360
      },
      {
        "src": "/assets/optimized/catalog/prod-silico-manganese-w720-044ae311cf.webp",
        "width": 720
      },
      {
        "src": "/assets/optimized/catalog/prod-silico-manganese-w1000-672b64617e.webp",
        "width": 1000
      }
    ]
  },
  "/assets/lauls-catalog/prod-ss-wire-rods.jpg": {
    "avif": [
      {
        "src": "/assets/optimized/catalog/prod-ss-wire-rods-w360-2ce900e2dd.avif",
        "width": 360
      },
      {
        "src": "/assets/optimized/catalog/prod-ss-wire-rods-w720-de89d4b330.avif",
        "width": 720
      },
      {
        "src": "/assets/optimized/catalog/prod-ss-wire-rods-w1000-2860a8061d.avif",
        "width": 1000
      }
    ],
    "webp": [
      {
        "src": "/assets/optimized/catalog/prod-ss-wire-rods-w360-02f5c91d6e.webp",
        "width": 360
      },
      {
        "src": "/assets/optimized/catalog/prod-ss-wire-rods-w720-094228411d.webp",
        "width": 720
      },
      {
        "src": "/assets/optimized/catalog/prod-ss-wire-rods-w1000-8f2bc262d4.webp",
        "width": 1000
      }
    ]
  },
  "/assets/lauls-ev-truck-hero.png": {
    "webp": [
      {
        "src": "/assets/optimized/brand/lauls-ev-truck-hero-w960-57a159330b.webp",
        "width": 960
      },
      {
        "src": "/assets/optimized/brand/lauls-ev-truck-hero-w1787-e8fec65352.webp",
        "width": 1787
      }
    ]
  },
  "/assets/train/train.webp": {
    "webp": [
      {
        "src": "/assets/optimized/train/train-fa43b0af05.webp",
        "width": 1100
      }
    ]
  },
  "/assets/train/train-shadow.webp": {
    "webp": [
      {
        "src": "/assets/optimized/train/train-shadow-1c3d07d006.webp",
        "width": 1240
      }
    ]
  }
};

export const ENVIRONMENT_MEDIA_KEY = "/assets/aistudio/Isometric_Industrial_Logistics_Complex_0759c874.png";
export const STAGE4_MEDIA_KEY = "/assets/aistudio/part_2_e9305922.png";
export const TRAIN_SPRITE_URL = "/assets/optimized/train/train-fa43b0af05.webp";
export const TRAIN_SHADOW_URL = "/assets/optimized/train/train-shadow-1c3d07d006.webp";
