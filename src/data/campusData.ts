export type LocationId =
  | 'overview'
  | 'building1'
  | 'disciplineOffice'
  | 'parking'
  | 'football'
  | 'dome'
  | 'flagpole'
  | 'building3'
  | 'cafeteria'
  | 'auditorium'
  | 'westBuilding'
  | 'yellowBuilding'
  | 'gate'
  | 'road';

export interface CampusLocation {
  id: LocationId;
  nameTh: string;
  shortLabel: string;
  nameEn: string;
  zone: string;
  description: string;
  swatchColor: string;
  labelPosition?: [number, number, number];
  cameraPosition: [number, number, number];
  cameraTarget: [number, number, number];
  showLabel: boolean;
}

// Elevated diorama overview framing the full Samphran Witthaya School campus
export const OVERVIEW_CAMERA = {
  position: [-10, 62, 86] as [number, number, number],
  target: [2, 0, 2] as [number, number, number],
};

export const CAMPUS_LOCATIONS: CampusLocation[] = [
  {
    id: 'overview',
    nameTh: 'มุมมองรวมทั้งโรงเรียน',
    shortLabel: 'โรงเรียนสามพรานวิทยา',
    nameEn: 'Campus Overview',
    zone: 'ทั้งหมด',
    description: 'แผนที่ 3 มิติโรงเรียนสามพรานวิทยา อ้างอิงตำแหน่งอาคารจริง ลากเพื่อหมุน 360 องศาและเลื่อนซูมได้อย่างลื่นไหล',
    swatchColor: '#16a34a',
    cameraPosition: OVERVIEW_CAMERA.position,
    cameraTarget: OVERVIEW_CAMERA.target,
    showLabel: false,
  },
  {
    id: 'building1',
    nameTh: 'อาคารเรียน 1',
    shortLabel: 'อาคารเรียน 1',
    nameEn: 'Academic Building 1',
    zone: 'ทิศเหนือ',
    description: 'อาคารเรียนหลักหลังยาว หลังคาสีขาวคาดเส้นแนวนอนสีชมพูอ่อน ทอดยาวเกือบถึงโรงอาหาร พร้อมพื้นที่นั่งเล่นด้านหน้าอาคาร',
    swatchColor: '#f4a6c2',
    labelPosition: [2, 16.5, -35],
    cameraPosition: [4, 21, -2],
    cameraTarget: [2, 4.8, -33],
    showLabel: true,
  },
  {
    id: 'disciplineOffice',
    nameTh: 'ห้องปกครอง',
    shortLabel: 'ห้องปกครอง',
    nameEn: 'Student Affairs Office',
    zone: 'ทิศเหนือ',
    description: 'อาคารห้องปกครองตั้งอยู่ตรงหน้าทางเข้าโรงเรียนทางด้านซ้ายมือ มุงหลังคาสีส้มอิฐพร้อมป้ายชัดเจน',
    swatchColor: '#d96b38',
    labelPosition: [21.5, 8.6, -24.5],
    cameraPosition: [35, 13, -12],
    cameraTarget: [20.5, 2.2, -24.5],
    showLabel: true,
  },
  {
    id: 'parking',
    nameTh: 'ที่จอดรถหลังห้องปกครอง',
    shortLabel: 'ที่จอดรถ',
    nameEn: 'Staff Parking Lot',
    zone: 'ทิศเหนือ',
    description: 'ลานจอดรถตั้งอยู่ด้านหลังห้องปกครอง ข้างทางเดินหน้าอาคารเรียน 1 และขอบเหนือของสนามฟุตบอล',
    swatchColor: '#475569',
    labelPosition: [10.0, 5.2, -24.5],
    cameraPosition: [12, 16, -9],
    cameraTarget: [10.0, 0.5, -24.5],
    showLabel: true,
  },
  {
    id: 'football',
    nameTh: 'สนามฟุตบอลและลู่วิ่ง',
    shortLabel: 'สนามฟุตบอล',
    nameEn: 'Football Field & Track',
    zone: 'โซนกลาง',
    description: 'สนามฟุตบอลหญ้าสีเขียวขนาดใหญ่แนวเหนือ-ใต้ ล้อมรอบด้วยลู่วิ่งสีส้มอิฐใจกลางโรงเรียน',
    swatchColor: '#22c55e',
    labelPosition: [8, 5.2, -2],
    cameraPosition: [20, 34, 28],
    cameraTarget: [8, 0, -2],
    showLabel: true,
  },
  {
    id: 'cafeteria',
    nameTh: 'โรงอาหาร',
    shortLabel: 'โรงอาหาร',
    nameEn: 'School Cafeteria',
    zone: 'ทิศตะวันตก',
    description: 'โรงอาหารฝั่งตะวันตกตอนบน ใกล้ปลายอาคารเรียน 1 ภายในมีโต๊ะอาหารหลากสีสันและโคมไฟสว่างอบอุ่นยามค่ำคืน',
    swatchColor: '#64748b',
    labelPosition: [-30, 10.6, -20.5],
    cameraPosition: [-10, 16, -5],
    cameraTarget: [-30, 2.5, -20.5],
    showLabel: true,
  },
  {
    id: 'auditorium',
    nameTh: 'หอประชุมสามพรานวิทยา',
    shortLabel: 'หอประชุม',
    nameEn: 'School Auditorium',
    zone: 'ทิศตะวันตก',
    description: 'หอประชุมและอาคารอเนกประสงค์หลังคาสีเทาเข้ม ตั้งอยู่ตรงกลางฝั่งตะวันตก พร้อมมุขทางเข้าสีเขียว',
    swatchColor: '#4b5563',
    labelPosition: [-29, 14.6, -3.5],
    cameraPosition: [-4, 20, 14],
    cameraTarget: [-29, 4.5, -3.5],
    showLabel: true,
  },
  {
    id: 'westBuilding',
    nameTh: 'อาคารเรียน 3 (ฝั่งตะวันตก)',
    shortLabel: 'อาคารหลังคาส้มอิฐ',
    nameEn: 'West Academic Wing',
    zone: 'ทิศตะวันตก',
    description: 'อาคารเรียนแนวยาวหลังคาสีส้มอิฐ ทอดตัวแนวเหนือ-ใต้เลียบฝั่งซ้ายของสนามฟุตบอลและโดมอเนกประสงค์',
    swatchColor: '#e06e3c',
    labelPosition: [-14, 14.4, 19],
    cameraPosition: [10, 22, 34],
    cameraTarget: [-14, 4.5, 19],
    showLabel: true,
  },
  {
    id: 'yellowBuilding',
    nameTh: 'กลุ่มอาคารสีเหลือง',
    shortLabel: 'อาคารสีเหลือง',
    nameEn: 'Yellow Roof Buildings',
    zone: 'ทิศตะวันตก',
    description: 'กลุ่มอาคารหลังคาสีเหลืองสดใสด้านหลังอาคารเรียนฝั่งตะวันตกและใต้หอประชุม',
    swatchColor: '#eab308',
    labelPosition: [-29, 11.2, 16.5],
    cameraPosition: [-16, 20, 36],
    cameraTarget: [-29, 3.5, 16.5],
    showLabel: true,
  },
  {
    id: 'dome',
    nameTh: 'โดมอเนกประสงค์',
    shortLabel: 'โดมอเนกประสงค์',
    nameEn: 'Multipurpose Dome',
    zone: 'ทิศใต้',
    description: 'โดมโครงเหล็กหลังคาโค้งสีส้มอิฐขนาดใหญ่ด้านใต้ของสนามฟุตบอล พร้อมไฟสปอร์ตไลท์ส่องสว่างตอนกลางคืน',
    swatchColor: '#d96b38',
    labelPosition: [7, 13.8, 25.5],
    cameraPosition: [20, 20, 50],
    cameraTarget: [7, 4, 25.5],
    showLabel: true,
  },
  {
    id: 'flagpole',
    nameTh: 'เสาธงชาติ',
    shortLabel: 'เสาธงชาติ',
    nameEn: 'Flagpole Plaza',
    zone: 'ทิศใต้',
    description: 'ลานเสาธงชาติไทยตั้งเด่นบริเวณด้านหน้าโดมอเนกประสงค์ ระหว่างโดมกับอาคารเรียน 3',
    swatchColor: '#2563eb',
    labelPosition: [7, 15.6, 35.0],
    cameraPosition: [16, 13, 47],
    cameraTarget: [7, 6.5, 35.0],
    showLabel: true,
  },
  {
    id: 'building3',
    nameTh: 'อาคารเรียน 3 (ฝั่งใต้)',
    shortLabel: 'อาคารเรียน 3',
    nameEn: 'Academic Building 3 (South)',
    zone: 'ทิศใต้',
    description: 'อาคารเรียนแนวยาวหลังคาสีส้มอิฐบริเวณขอบใต้สุดของโรงเรียน พร้อมมุขทางเข้าฝั่งถนนสุขาภิบาล 10',
    swatchColor: '#c95a2b',
    labelPosition: [2, 13.8, 44.5],
    cameraPosition: [22, 22, 72],
    cameraTarget: [2, 4.5, 44.5],
    showLabel: true,
  },
  {
    id: 'gate',
    nameTh: 'ประตูและป้ายโรงเรียน',
    shortLabel: 'ทางเข้า-ออก',
    nameEn: 'Main Entrance & Sign',
    zone: 'ทิศตะวันออก',
    description: 'ประตูทางเข้า-ออกหลักและป้ายชื่อโรงเรียนสามพรานวิทยา บริเวณมุมขวาบนติดถนนซอยสุขาภิบาล 10',
    swatchColor: '#1e3a8a',
    labelPosition: [30.5, 10.6, -32.8],
    cameraPosition: [54, 16, -20],
    cameraTarget: [30.5, 3.2, -32.8],
    showLabel: true,
  },
  {
    id: 'road',
    nameTh: 'ถนนซอยสุขาภิบาล 10',
    shortLabel: 'ซอยสุขาภิบาล 10',
    nameEn: 'Soi Sukhaphiban 10',
    zone: 'ทิศตะวันออก',
    description: 'ถนนซอยสุขาภิบาล 10 ทอดยาวเลียบข้างโรงเรียนฝั่งตะวันออก พร้อมเสาไฟถนนที่สว่างขึ้นในตอนกลางคืน',
    swatchColor: '#334155',
    labelPosition: [30, 6.2, 6],
    cameraPosition: [58, 24, 34],
    cameraTarget: [30, 1.5, 0],
    showLabel: true,
  },
];
