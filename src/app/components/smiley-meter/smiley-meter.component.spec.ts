import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SmileyMeterComponent } from './smiley-meter.component';
import { By } from '@angular/platform-browser';

describe('SmileyMeterComponent', () => {
  let component: SmileyMeterComponent;
  let fixture: ComponentFixture<SmileyMeterComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SmileyMeterComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(SmileyMeterComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should set default learningCoins to 0', () => {
    expect(component.learningCoins).toBe(0);
  });

  it('should return correct text for learningCoins = 0', () => {
    component.learningCoins = 0;
    expect(component.getHighlightedSmileyText()).toBe('Poor progress, work harder');
  });

  it('should return correct text for learningCoins = 2500', () => {
    component.learningCoins = 2500;
    expect(component.getHighlightedSmileyText()).toBe('Neutral streak, aim higher!');
  });

  it('should return correct text for learningCoins = 5000', () => {
    component.learningCoins = 5000;
    expect(component.getHighlightedSmileyText()).toBe('Great progress, cosmonauts excelling');
  });

  it('should highlight the correct smiley for 0 learningCoins', () => {
    component.learningCoins = 0;
    fixture.detectChanges();
    expect(component.isColoredSmiley(0)).toBeTrue();
    expect(component.isColoredSmiley(1)).toBeFalse();
    expect(component.isColoredSmiley(2)).toBeFalse();
  });

  it('should highlight the correct smiley for 2500 learningCoins', () => {
    component.learningCoins = 2500;
    fixture.detectChanges();
    expect(component.isColoredSmiley(0)).toBeFalse();
    expect(component.isColoredSmiley(1)).toBeTrue();
    expect(component.isColoredSmiley(2)).toBeFalse();
  });

  it('should highlight the correct smiley for 5000 learningCoins', () => {
    component.learningCoins = 5000;
    fixture.detectChanges();
    expect(component.isColoredSmiley(0)).toBeFalse();
    expect(component.isColoredSmiley(1)).toBeFalse();
    expect(component.isColoredSmiley(2)).toBeTrue();
  });

  it('should render the correct number of smileys', () => {
    fixture.detectChanges();
    const smileys = fixture.debugElement.queryAll(By.css('.smiley-meter'));
    expect(smileys.length).toBe(3);
  });

  it('should update the smiley-text dynamically', () => {
    component.learningCoins = 5000;
    fixture.detectChanges();
    const smileyText = fixture.debugElement.query(By.css('.smiley-text')).nativeElement.textContent;
    expect(smileyText).toContain('Great progress, cosmonauts excelling');
  });
});
