export interface Badge {
    id: string;
    name: string;
    image: string;
    status: 'locked' | 'unlocked';
}
