"""Mechanism tests for the kitchen analyses. No data downloads."""
import sys
from fractions import Fraction
from itertools import permutations, product
from pathlib import Path
import unittest

sys.path.insert(0,str(Path(__file__).resolve().parents[1] / 'research'))
from crossover import TIMED, Take, contrast, contrasts, score, select
from history import filter_pairs


def times(xs):
    return {i: Fraction(v) for i,v in enumerate(xs)}


class Timings(unittest.TestCase):
    def test_bounds_at_all_corners(self):
        # Enumerate the eight separate start and finish errors, not the
        # reduced interval bounds used in the analysis.
        durations = [11, 7, 8, 15]
        a,b=times(durations[:2]),times(durations[2:])
        value, low = contrast(a,b,0,1)
        ratios=[]
        for signs in product([-1,1],repeat=8):
            x,y,z,w=[d+signs[2*i]-signs[2*i+1] for i,d in enumerate(durations)]
            ratios.append(Fraction(x*w,y*z))
        self.assertEqual(min(ratios),low)
        self.assertEqual(value,Fraction(165,56))
        self.assertGreater(low,1)
        self.assertEqual(score((0,1),b,a)['reversed'],1)
        self.assertEqual(score((0,1),a,b)['robust'],1)

    def test_no_hint_from_uniform_speed_or_missing_evidence(self):
        a,b=times([10,20,30]),times([35,70,105])
        candidates=contrasts(a,b,[0,1,2])
        self.assertIsNone(select(candidates,True))
        self.assertEqual(score(None,a,b)['abstain'],1)
        self.assertEqual(select(candidates,False),(0,1))
        self.assertEqual(score((0,1),a,b)['nominal'],0.5)
        self.assertEqual(contrast(times([1,6]),times([6,1]),0,1)[1],0)
        self.assertEqual(score((0,1),times([10,6]),times([6,10]))['uncertain'],1)

    def test_time_filter(self):
        for text in ['Stir 30 seconds','Wait for 3 min.','Continue 1h','Rest 45s','for 1 hour']:
            self.assertIsNotNone(TIMED.search(text),text)
        for text in ['Mix the ingredients','Chop the mint','Sprinkle the remaining sugar']:
            self.assertIsNone(TIMED.search(text),text)

    def test_destination_durations_never_select_a_question(self):
        words={0:'Fold',1:'Mix',2:'Serve',3:'Rest for five minutes'}
        def take(d,order):return Take(words,times(d),order)
        source=[take([20,6,15,90],(0,1,2,3)),take([5,16,8,10],(0,1,2,3))]
        simple=filter_pairs([*source,*source])
        self.assertTrue(all(value==(0,1) for value in simple.values()))
        for order in permutations(range(4)):
            a=filter_pairs([*source,source[0],take([99,100,1,4],order)])
            b=filter_pairs([*source,source[0],take([1,1,99,9999],order)])
            self.assertEqual(a,b)
            for k in ['unrestricted','source']:
                self.assertEqual(a[k],simple[k])
            for v in a.values():
                if v is not None:self.assertNotIn(3,v)

    def test_preceding_set_has_information_beyond_position(self):
        words={0:'Fold',1:'Mix',2:'Chill 5 min',3:'Rest 3 min'}
        a=Take(words,times([20,6,8,4]),(2,0,3,1))
        b=Take(words,times([5,16,5,3]),(2,0,3,1))
        d=Take(words,b.time,(3,0,2,1))
        options=filter_pairs([a,b,a,d])
        self.assertEqual(options['position'],(0,1))
        self.assertIsNone(options['history'])
        self.assertEqual(options['source'],(0,1))
        self.assertIsNone(filter_pairs([a,d,a,b])['source'])


if __name__ == '__main__':
    unittest.main()
