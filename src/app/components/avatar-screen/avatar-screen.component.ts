import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { KeycloakService } from 'keycloak-angular';


@Component({
 selector: 'app-avatar-screen',
 standalone: true,
 imports: [CommonModule],
 templateUrl: './avatar-screen.component.html',
 styleUrl: './avatar-screen.component.css'
})
export class AvatarScreenComponent {
 stars: Array<{ left: string; top: string; delay: number; dx: number; dy: number }> = [];
 hoveredAvatar: string = '';


 constructor(
   private router: Router,
   private keycloakService: KeycloakService,
 ) {}


 async ngOnInit() {
   this.generateStars();


   const profile: any = await this.keycloakService.loadUserProfile();


   // ✅ Save UID and email
   sessionStorage.setItem('uid', profile.id);
   sessionStorage.setItem('email', profile.email);
  
 


  
 }


 // Avatar click handlers
 cosmonautNavigate(avatar: string): void {
   this.router.navigate(['/home'], { queryParams: { avatar } });
 }


 guardianNavigate(avatar: string): void {
   this.router.navigate(['/galaxy'], { queryParams: { avatar } });
 }
 generalNavigate(avatar: string): void {
   this.router.navigate(['/stars'], { queryParams: { avatar } });
 }


 // Starfield generator
 generateStars(): void {
   for (let i = 0; i < 100; i++) {
     this.stars.push({
       left: `${Math.random() * 100}vw`,
       top: `${Math.random() * 100}vh`,
       delay: Math.random() * 2,
       dx: (Math.random() - 0.5) * 200,
       dy: (Math.random() - 0.5) * 200
     });
   }
 }
}
