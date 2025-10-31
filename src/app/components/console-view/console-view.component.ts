import { CommonModule, DatePipe } from '@angular/common';
import {
  Component,
  ElementRef,
  HostListener,
  inject,
  OnInit,
  ViewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { MissionStateService } from '../../services/missionstateservice/mission-state.service';
import { AuthService } from '../../../auth/auth.service';
import { BadgeServiceService } from '../../services/badgesservice/badge-service.service';
import { Subscription } from 'rxjs';
import { CoinService } from '../../services/coinsservice/coin.service';
import { KeycloakService } from 'keycloak-angular';
import { LoaderComponent } from "../../loader/loader.component";

export interface UserProfile {
  project: string;
  department: string;
  image: string;
  uid: string;
  uname: string;
  email: string;
  learningCoins: number;
  badgeProgress: any[];
}
export interface ProfileData {
  name: string;
  email: string;
  image?: string;
  department?: string;
  project?: string;
}

@Component({
  selector: 'app-console-view',
  standalone: true,
  imports: [
    CommonModule,
    LoaderComponent
],
  templateUrl: './console-view.component.html',
  styleUrl: './console-view.component.css',
})
export class ConsoleViewComponent implements OnInit {
  missionSteps: string[] = [];
  activeStep: number = 0;
  progressPercentage = 0;
  isProfilePopupVisible = false;
  isEditProfileVisible = false;
  isRewardDetailsVisible = false;
  isNotificationVisible = false;
  activeTab = 'learning';
  activeSubTab = 'inProgress';
  currentPage = 1;
  totalPages = 2;
  showPopup = false;
  selectedTab = 'learning';
  selectedStatus = 'inProgress';
  selectedMission = '';
  userProfile: UserProfile | null = null;
  profileData: ProfileData | null = null;
  uid: string = '';
  
  learningThresholds = [0, 1000, 2000, 3000, 5000]; // Define learning coins required for each role
  // Adjust these values based on logic
  completedBadges: any[] = [];
  allBadges: any[] = [];
  isProfileDropdownVisible: boolean = false;
  oroleBadges: { orlid: number; bstatus: string }[] = [];
 
  // basePositions: number[] = [8, 26, 44, 62, 80];
   
  // roleThresholds: number[] = [21, 22, 23, 24, 25];
  astronautPosition: string = '8%'; // Default starting position
  roleBadgeCounts: { [roleName: string]: number } = {};
  userBadges: any[] = [];
  roleIdNameMap: { [orlid: string]: string } = {};

  private refreshSubscription: Subscription | null = null;

  private datePipe = inject(DatePipe);

   isLoading: boolean = true;
  constructor(
    private router: Router,
    private missionStateService: MissionStateService,
    private authService: AuthService,
    private badgeService: BadgeServiceService,
    private coinService: CoinService,
    private keycloakService: KeycloakService
  ) {}

  ngOnInit(): void {
     const uuid = sessionStorage.getItem('uid');
   if(uuid){
   
     this.uid=uuid;
  
   
    
   }
    console.log('All badges:', this.allBadges);
    console.log('Completed badges:', this.completedBadges);
    this.loadUserProfile();

    if (!this.userProfile?.uid) {
      this.fetchUserProfile().then((res) => {
        this.loadUserProfile();
      }); // Ensures user profile is set before fetching data
    }

    if (this.userProfile?.uid) {
      this.profileData = {
        name: this.userProfile.uname,
        email: this.userProfile.email,
        image: this.userProfile?.image || '/assets/profile_img.png',
        department: this.userProfile?.department || 'N/A',
        project: this.userProfile?.project || 'N/A',
      };
      this.refreshBadges();

      this.fetchUserCoins(this.uid);
      this.fetchUserBadgesAndRoles(this.uid); // ✅ added line
    } else {
      console.warn(
        '❗ User profile not found. Coins and badges cannot be fetched.'
      );
    }

    this.fetchAllRoles(); // No dependency on coins
  }

  refreshBadges(): void {
    if (!this.userProfile?.uid) {
      console.error('❌ UID is missing. Badges cannot be fetched.');
      return;
    }

    this.badgeService.getBadgesByUid(this.uid).subscribe({
      next: (response: any) => {
        if (response && Array.isArray(response.data)) {
          // ✅ Store ALL badges for total count
          this.allBadges = response.data;

          // ✅ Filter and store only completed badges for completed count
          this.completedBadges = response.data
            .filter(
              (badge: any) =>
                badge.bstatus?.trim().toLowerCase() === 'completed'
            )
            .map((badge: any) => ({
              ...badge,
              completedAt:
                this.datePipe.transform(badge.unlocked_at, 'dd MMM yyyy') ||
                'N/A',
              btype: this.getBadgeTypeByStatus(badge.bstatus),
            }));
        } else {
          console.warn('⚠️ No badges found.');
          this.completedBadges = [];
          this.allBadges = [];
        }
      },
      error: (error) => {
        console.error('❌ Error fetching badges:', error);
        this.completedBadges = [];
        this.allBadges = [];
      },
    });
  }

  getBadgeTypeByStatus(bstatus: string, btype?: string): string {
    if (btype) return btype.toLowerCase().trim(); // Preserve original type if available

    switch (bstatus.toLowerCase().trim()) {
      case 'completed':
        return 'learning';
      case 'assigned':
        return 'earning';
      case 'inprogress':
        return 'contribution';
      default:
        return 'unknown';
    }
  }

  loadUserProfile(): void {
    // Load from localStorage to minimize API calls
    const storedUserProfile = localStorage.getItem('userProfile');

    if (storedUserProfile) {
      this.userProfile = JSON.parse(storedUserProfile);
      this.fetchAllRoles();
    } else {
      this.fetchUserProfile();
    }
  }

  async fetchUserProfile(): Promise<string | void> {
    try {
      const user = await this.authService.getUser();

      if (!user?.email) {
        console.error('❌ Auth user missing');
        return;
      }

      const response: any = await this.badgeService
        .getUserProfile({ email: user.email })
        .toPromise();

      if (response.code === 2000 && response.data) {
        const apiUser = response.data;

        // this.uid = apiUser.uid;
        this.userProfile = {
          uid: this.uid,
          uname: apiUser.uname,
          email: apiUser.email,
          image: this.userProfile?.image || '/assets/default-avatar.png',
          department: this.userProfile?.department || 'N/A',
          project: this.userProfile?.project || 'N/A',
          learningCoins: 0,
          badgeProgress: [],
        };

        localStorage.setItem('userProfile', JSON.stringify(this.userProfile));

        return this.uid; // 🔹 Critical fix — return UID
      } else {
        console.error('❌ API returned unexpected data format:', response);
      }
    } catch (error) {
      console.error('❌ fetchUserProfile error:', error);
      throw error;
    }
  }

  fetchAllRoles(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.badgeService.getAllRoles().subscribe({
        next: (response: {
          data: { orid: number; orlid: number; orname: string }[];
        }) => {
          this.missionSteps = response.data.map((role) => role.orname);

          response.data.forEach((role) => {
            this.roleIdNameMap[role.orlid] = role.orname;
          });
              this.isLoading = false;
          resolve();
        },
        error: (err) => {
          console.error('Error fetching roles:', err);
          this.missionSteps = [];
          reject(err);
        },
      });
    });
  }

  isGoldenStar(index: number, step: any): boolean {
    // console.log('active step is ', step);

    if (index === step) return true;

    const role = this.missionSteps[index];

    const badgesForRole = this.userBadges.filter(
      (badge) => this.roleIdNameMap[badge.orlid] === role
    );

    const totalForRole = badgesForRole.length;

    if (totalForRole === 0) return false;

    const completedForRole = badgesForRole.filter(
      (badge) => badge.bstatus?.toLowerCase() === 'completed'
    ).length;

    return completedForRole === totalForRole && totalForRole > 0;
  }

  getProgressWidth(index: number): string {
    const role = this.missionSteps[index];

    const badgesForRole = this.userBadges.filter(
      (badge) => this.roleIdNameMap[badge.orlid] === role
    );

    const totalForRole = badgesForRole.length;

    if (totalForRole === 0) return '0%';

    const completedForRole = badgesForRole.filter(
      (badge) => badge.bstatus?.toLowerCase() === 'completed'
    ).length;

    const percent = (completedForRole / totalForRole) * 100;

    return `${Math.min(percent, 100)}%`;
  }

  public getBadgeCount(bstatus: string): number {
    if (!this.completedBadges || this.completedBadges.length === 0) {
      console.warn(`⚠️ No completed badges found for status: ${bstatus}`);
      return 0;
    }
    return this.completedBadges.filter(
      (badge) => badge.bstatus?.trim().toLowerCase() === bstatus.toLowerCase()
    ).length;
  }

  public getTotalBadgeCount(): number {
    return this.allBadges?.length || 0;
  }

  fetchUserCoins(uid: string): void {
    this.badgeService.getUserCoins(uid).subscribe(
      (response) => {
        if (response && response.total_learning_coins !== undefined) {
          // ✅ Update the learning coins immediately
          this.userProfile!.learningCoins = response.total_learning_coins;

          // ✅ Store updated user profile in local storage (optional)
          localStorage.setItem('userProfile', JSON.stringify(this.userProfile));

          // ✅ Trigger astronaut position update immediately
          this.updateAstronautPosition();
        }
      },
      (error) => {
        console.error('Error fetching user learning coins:', error);
      }
    );
  }
  getRoleName(orlid: number | string): string | undefined {
    return this.roleIdNameMap[orlid?.toString()];
  }

  fetchUserBadgesAndRoles(uid: string): void {
    this.badgeService.getBadgesByUid(uid).subscribe(
      (response) => {
        console.log('🎯 Badge Response:', response);
        const badges = Array.isArray(response.data) ? response.data : [];

        this.userBadges = badges;

        const roleBadgeCounts: { [role: string]: number } = {};
        badges.forEach((badge: any) => {
          const orlid = badge.orlid;
          const roleName = this.getRoleName(badge.orlid);

          console.log(`🧩 Badge orlid: ${orlid}`);
          console.log(`🔗 Mapped roleName: ${roleName}`);

          if (!roleName) {
            console.warn(
              `⚠️ No role name found in roleIdNameMap for orlid: ${orlid}`
            );
            return;
          }

          if (!roleBadgeCounts[roleName]) roleBadgeCounts[roleName] = 0;
          roleBadgeCounts[roleName]++;
        });

        this.roleBadgeCounts = roleBadgeCounts;
        this.updateAstronautPosition();
      },
      (error) => {
        console.error('Error fetching user badges:', error);
      }
    );
  }

  updateAstronautPosition(): void {
    if (!this.userBadges || !this.missionSteps.length || !this.roleIdNameMap) {
      console.warn(
        '⛔ Missing required data (userBadges, missionSteps, or roleIdNameMap)'
      );
      return;
    }

    // const basePositions = [8, 26, 44, 62, 80]; 

    
   const basePositions = [8, 23, 38, 53, 68]; 

    this.activeStep = 0;
    this.astronautPosition = `${basePositions[0]}%`;
    this.progressPercentage = 0;

    let foundCurrentStep = false;

    for (let i = 0; i < this.missionSteps.length; i++) {
      const role = this.missionSteps[i];

      const badgesForRole = this.userBadges.filter(
        (badge) =>
          this.roleIdNameMap[badge.orlid]?.toLowerCase().trim() ===
          role?.toLowerCase().trim()
      );

      const totalForRole = badgesForRole.length;
      const completedForRole = badgesForRole.filter(
        (badge) => badge.bstatus?.toLowerCase() === 'completed'
      ).length;

      // 🐛 Debug logs for current role
      console.log(`🔍 Role: ${role}`);
      console.log(`🔢 Total Badges: ${totalForRole}`);
      console.log(`✅ Completed Badges: ${completedForRole}`);

      // Skip roles that don't have any badges assigned
      if (totalForRole === 0) {
        console.log(`⏭️ Skipping ${role} — no badges.`);
        continue;
      }

      if (completedForRole < totalForRole) {
        // 🚀 User is currently progressing within this role
        const progressWithinRole = completedForRole / totalForRole;
        const basePos = basePositions[i];
        const nextPos = basePositions[i + 1] ?? basePos;
        const interpolatedPos =
          basePos + (nextPos - basePos-3) * progressWithinRole;

        console.log(`📍 Interpolated Position: ${interpolatedPos}%`);

        this.activeStep = i;
        this.astronautPosition = `${interpolatedPos}%`;
        this.progressPercentage =
          ((i + progressWithinRole) / (this.missionSteps.length - 1)) * 100;
        foundCurrentStep = true;

        console.log(
          `🚀 Astronaut at step ${i}, position: ${this.astronautPosition}`
        );
        console.log(`📈 Progress %: ${this.progressPercentage}`);
        break;
      }
    }

    if (!foundCurrentStep) {
      // ✅ All assigned role badges are completed

      let lastFullyCompletedRoleIndex = 0;

      for (let i = this.missionSteps.length - 1; i >= 0; i--) {
        const role = this.missionSteps[i];
        const badgesForRole = this.userBadges.filter(
          (badge) =>
            this.roleIdNameMap[badge.orlid]?.toLowerCase().trim() ===
            role?.toLowerCase().trim()
        );

        const total = badgesForRole.length;
        const completed = badgesForRole.filter(
          (badge) => badge.bstatus?.toLowerCase() === 'completed'
        ).length;

        if (total > 0 && completed === total) {
          lastFullyCompletedRoleIndex = i;
          break;
        }
      }

      // ➕ Move astronaut to the **start of next step**, if any
      const nextIndex = lastFullyCompletedRoleIndex + 1;
      const finalIndex =
        nextIndex < basePositions.length
          ? nextIndex
          : lastFullyCompletedRoleIndex;

      this.activeStep = finalIndex;
      this.astronautPosition = `${basePositions[finalIndex]}%`;
      this.progressPercentage =
        (finalIndex / (this.missionSteps.length - 1)) * 100;

      console.log(`🏁 All assigned badges completed.`);
      console.log(
        `🚀 Astronaut aligned to role index ${finalIndex} at position: ${this.astronautPosition}`
      );
      console.log(`📈 Final progress: ${this.progressPercentage}%`);
    }
  }

  getAstronautPosition(): string {
    return this.astronautPosition;
  }
}
