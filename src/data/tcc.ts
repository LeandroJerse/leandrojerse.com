/** F1 de indivíduos agregado nos testes das cinco dobras — visem-sperm-tracking README (branch apenasavaliacao-deteccao). */
export interface TccSystem { name: string; family: "Clássico" | "Híbrido" | "Moderno"; f1Raw: number; f1Pipeline: number }

export const tccSystems: TccSystem[] = [
  { name: "Limiarização clássica", family: "Clássico", f1Raw: 0.4008, f1Pipeline: 0.4289 },
  { name: "Blobs clássico", family: "Clássico", f1Raw: 0.5699, f1Pipeline: 0.5948 },
  { name: "Watershed clássico", family: "Clássico", f1Raw: 0.4403, f1Pipeline: 0.4611 },
  { name: "Limiarização híbrida", family: "Híbrido", f1Raw: 0.5125, f1Pipeline: 0.6304 },
  { name: "Blobs híbrido", family: "Híbrido", f1Raw: 0.6675, f1Pipeline: 0.6435 },
  { name: "Watershed híbrido", family: "Híbrido", f1Raw: 0.4982, f1Pipeline: 0.5406 },
  { name: "YOLO11s", family: "Moderno", f1Raw: 0.7171, f1Pipeline: 0.7185 },
  { name: "Faster R-CNN", family: "Moderno", f1Raw: 0.7248, f1Pipeline: 0.7188 },
  { name: "SSDLite-MobileNetV3", family: "Moderno", f1Raw: 0.4756, f1Pipeline: 0.488 },
];
