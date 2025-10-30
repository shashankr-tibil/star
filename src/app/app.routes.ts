import { Routes } from '@angular/router';
import { AvatarScreenComponent } from './components/avatar-screen/avatar-screen.component';
import { GoogleComponent } from './components/google/google.component';
import { MissionComponent } from './components/mission/mission.component';
import { ConsoleViewComponent } from './components/console-view/console-view.component';
import { MyJourneyComponent } from './components/my-journey/my-journey.component';
import { CurrentMissionComponent } from './components/current-mission/current-mission.component';
import { UpcomingMissionComponent } from './components/upcoming-mission/upcoming-mission.component';
import { LearningBadgesComponent } from './components/learning-badges/learning-badges.component';
import { LandingPageComponent } from './components/landing-page/landing-page.component';
import { RoleGuard } from './role.guard';
import { Loader } from 'three/src/Three.Core.js';
import { LoaderComponent } from './loader/loader.component';
import { CompletedMissionComponent } from './components/completed-mission/completed-mission.component';




export const routes: Routes = [
 { path: '', redirectTo: 'google', pathMatch: 'full' },
 { path: 'google', component: GoogleComponent },


 {
   path: 'home',
   component: LandingPageComponent,
   canActivate: [RoleGuard],
   children: [
     { path: 'console-view', component: ConsoleViewComponent  },
     { path: 'current-mission', component: CurrentMissionComponent },
     { path: 'upcoming-mission', component: UpcomingMissionComponent },
     { path: 'my-journey', component: MyJourneyComponent },
     { path: 'learning-badges', component: LearningBadgesComponent },
     { path: 'mission', component: MissionComponent },
     {path:'loader',component:LoaderComponent},
     {path:'completed-mission',component:CompletedMissionComponent},
     { path: '', redirectTo: 'console-view', pathMatch: 'full' } // default child route
   ]
 },


 { path: 'avatar', component: AvatarScreenComponent ,canActivate: [RoleGuard], },
 { path: '**', redirectTo: 'google' }
 // { path: 'learning-badges', component: LearningBadgesComponent }
];





