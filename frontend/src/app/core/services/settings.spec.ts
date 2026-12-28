import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { Settings } from './settings';

describe('takeLanguageSwitched', () => {
  beforeEach(() => sessionStorage.clear());

  it('is false on a normal start', () => {
    expect(TestBed.inject(Settings).takeLanguageSwitched()).toBe(false);
  });

  it('is true once after the language was changed', () => {
    sessionStorage.setItem('chronicle.language-switched', 'true');
    const settings = TestBed.inject(Settings);
    expect(settings.takeLanguageSwitched()).toBe(true);
    expect(settings.takeLanguageSwitched()).toBe(false);
  });
});
