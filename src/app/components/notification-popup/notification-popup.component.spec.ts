import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NotificationPopupComponent } from './notification-popup.component';
import { By } from '@angular/platform-browser';

describe('NotificationPopupComponent', () => {
  let component: NotificationPopupComponent;
  let fixture: ComponentFixture<NotificationPopupComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NotificationPopupComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(NotificationPopupComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should display the notification popup header', () => {
    const headerElement = fixture.debugElement.query(By.css('.header'));
    expect(headerElement).toBeTruthy();

    const bellIcon = headerElement.query(By.css('.bell-icon'));
    expect(bellIcon).toBeTruthy();
    expect(bellIcon.nativeElement.getAttribute('src')).toBe('/assets/notification-bell.png');

    const headerText = headerElement.query(By.css('span'));
    expect(headerText.nativeElement.textContent).toBe('Notifications');

    const closeButton = headerElement.query(By.css('.close-btn'));
    expect(closeButton).toBeTruthy();
    expect(closeButton.nativeElement.textContent).toBe('✖');
  });

  it('should display the list of notifications', () => {
    const notificationItems = fixture.debugElement.queryAll(By.css('.notification-item'));
    expect(notificationItems.length).toBe(component.notifications.length);

    notificationItems.forEach((item, index) => {
      const notification = component.notifications[index];

      const icon = item.query(By.css('.notification-icon'));
      expect(icon.nativeElement.getAttribute('src')).toBe(notification.icon);

      const message = item.query(By.css('.message'));
      expect(message.nativeElement.textContent).toBe(notification.message);

      const time = item.query(By.css('.time'));
      expect(time.nativeElement.textContent).toBe(notification.time);

      const link = item.query(By.css('.external-link'));
      expect(link.nativeElement.getAttribute('href')).toBe(notification.link);
    });
  });

  it('should display "No notifications" when the notification list is empty', () => {
    component.notifications = [];
    fixture.detectChanges();

    const noNotificationsElement = fixture.debugElement.query(By.css('.no-notifications'));
    expect(noNotificationsElement).toBeTruthy();
    expect(noNotificationsElement.nativeElement.textContent).toBe('No notifications');

    const notificationItems = fixture.debugElement.queryAll(By.css('.notification-item'));
    expect(notificationItems.length).toBe(0);
  });

  it('should emit close event when the close button is clicked', () => {
    spyOn(component.close, 'emit');

    const closeButton = fixture.debugElement.query(By.css('.close-btn'));
    closeButton.triggerEventHandler('click', null);

    expect(component.close.emit).toHaveBeenCalled();
  });
});