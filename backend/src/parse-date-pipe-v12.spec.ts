import 'reflect-metadata';
import { BadRequestException, ParseDatePipe } from '@nestjs/common';

/**
 * Guards the ParseDatePipe validation added in @nestjs/common 12.6.3.
 *
 * Before 12.6.3, a numeric date without a year (`2/31`) and a year-first
 * month-name date after a weekday (`Thu 2024 Sept 31`) were accepted and
 * silently rolled into the next month by `new Date()`. The pipe must reject
 * them with a BadRequestException while still accepting real dates.
 */
describe('ParseDatePipe rejects impossible month days (v12.6.3)', () => {
  const pipe = new ParseDatePipe();

  it.each(['2/31', '6/31', '9/31', '11/31', 'Fri 2024 Feb 30', 'Mon 2024 Apr 31'])(
    'rejects %s because the day is past the end of its month',
    (value) => {
      expect(() => pipe.transform(value)).toThrow(BadRequestException);
    },
  );

  it('still accepts a real date', () => {
    expect(pipe.transform('2024-02-29')).toEqual(new Date('2024-02-29'));
  });
});
