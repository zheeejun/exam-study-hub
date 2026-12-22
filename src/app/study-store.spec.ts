import { TestBed } from '@angular/core/testing';
import { ExTagInput } from '../components';
import { addDays, daysBetween, isMastered, isReviewDue, nextReviewDate } from './study-store';

describe('study-store date logic', () => {
  it('adds days across month and year ends', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28');
  });

  it('counts days between dates', () => {
    expect(daysBetween('2026-12-22', '2027-07-10')).toBe(200);
    expect(daysBetween('2026-12-22', '2026-12-22')).toBe(0);
  });

  it('schedules reviews on growing intervals', () => {
    const note = { id: '1', cat: 'A', subject: 's', title: 't', content: '' };
    expect(isReviewDue(note, '2026-12-22')).toBeTrue(); // no dates: legacy note, due now
    expect(isReviewDue({ ...note, updatedAt: '2026-12-22' }, '2026-12-22')).toBeFalse();
    expect(isReviewDue({ ...note, updatedAt: '2026-12-21' }, '2026-12-22')).toBeTrue(); // 1 day after writing
    expect(isReviewDue({ ...note, reviewedAt: '2026-12-20', reviews: 2 }, '2026-12-22')).toBeFalse(); // 4-day interval
    expect(isReviewDue({ ...note, reviewedAt: '2026-12-18', reviews: 2 }, '2026-12-22')).toBeTrue();
    expect(nextReviewDate({ ...note, reviewedAt: '2026-12-20', reviews: 9 })).toBe('2027-01-19'); // capped at 30 days
    expect(isMastered({ ...note, reviews: 6 })).toBeTrue();
  });

  it('splits tags on full- and half-width commas, dropping # and duplicates', () => {
    const tags = TestBed.createComponent(ExTagInput).componentInstance;
    tags.value.set(['憲法']);
    const box = { value: '#人權， 憲法,比例原則 ' } as HTMLInputElement;
    tags.add(box);
    expect(tags.value()).toEqual(['憲法', '人權', '比例原則']);
    expect(box.value).toBe('');
  });
});
