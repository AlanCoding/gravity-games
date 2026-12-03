import unittest
from beanstalk_long_report import thin, validate_publication_run, release_baselines, signed_release

class PlotReductionTest(unittest.TestCase):
    def test_small_series_is_unchanged(self):
        points=[(i,i) for i in range(1000)]
        self.assertEqual(thin(points),points)

    def test_large_series_preserves_extrema_endpoints_and_order(self):
        points=[(i,0) for i in range(25000)]
        points[1234]=(1234,100)
        points[19999]=(19999,-100)
        result=thin(points,111)
        self.assertLessEqual(len(result),111)
        self.assertEqual(result[0],points[0])
        self.assertEqual(result[-1],points[-1])
        self.assertIn(points[1234],result)
        self.assertIn(points[19999],result)
        self.assertEqual(result,sorted(set(result)))

class PublicationInputTest(unittest.TestCase):
    def fixture(self):
        return dict(config=dict(ratio=100,dt=.1,control='live',feedPolicy='balanced',releaseCap=1,orbits=2000),snapshots=[dict(time=0)],events=[dict(event='launch',releaseResidual=.5)])

    def test_accepts_capped_initialization(self):
        validate_publication_run(self.fixture())

    def test_rejects_uncapped_baseline(self):
        r=self.fixture();del r['config']['releaseCap']
        with self.assertRaises(AssertionError):validate_publication_run(r)

    def test_rejects_restarted_segment(self):
        r=self.fixture();r['snapshots'][0]['time']=1237
        with self.assertRaises(AssertionError):validate_publication_run(r)

    def test_rejects_cap_violation(self):
        r=self.fixture();r['events'][0]['releaseResidual']=7
        with self.assertRaises(AssertionError):validate_publication_run(r)

class SignedReleaseTest(unittest.TestCase):
    def test_recovers_terminal_reference_and_preserves_sign(self):
        events=[dict(sourceOrigin=True,kind='upmass',rawRelease=17.,releaseResidual=.2),dict(sourceOrigin=True,kind='upmass',rawRelease=16.7,releaseResidual=.1)]
        baselines=release_baselines(events)
        self.assertAlmostEqual(baselines['upmass'],16.8)
        self.assertAlmostEqual(signed_release(events[0],baselines),.2)
        self.assertAlmostEqual(signed_release(events[1],baselines),-.1)
        self.assertAlmostEqual(signed_release(dict(sourceOrigin=False,kind='upmass',rawRelease=-.3,releaseResidual=.3),baselines),-.3)

    def test_rejects_inconsistent_terminal_reference(self):
        events=[dict(sourceOrigin=True,kind='upmass',rawRelease=17.,releaseResidual=.2),dict(sourceOrigin=True,kind='upmass',rawRelease=30.,releaseResidual=.1)]
        with self.assertRaises(AssertionError):release_baselines(events)

if __name__=='__main__': unittest.main()
