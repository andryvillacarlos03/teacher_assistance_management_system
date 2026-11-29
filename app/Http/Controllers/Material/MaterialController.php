<?php

namespace App\Http\Controllers\Material;

use App\Http\Controllers\Controller;
use App\Http\Requests\Material\MaterialRequest;
use App\Models\Subject;
use App\Models\TeachingResource;
use App\Services\MaterialService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class MaterialController extends Controller
{
    private const FILTERS = ['search', 'category', 'subject_id', 'type', 'sort'];

    public function __construct(private MaterialService $materials)
    {
    }

    public function index(Request $request): Response
    {
        $filters = $request->only(self::FILTERS);

        return Inertia::render('Materials/Materials', [
            'resources'      => $this->materials->paginate($filters),
            'filters'        => (object) $filters,
            'categories'     => TeachingResource::CATEGORIES,
            'categoryCounts' => (object) $this->materials->categoryCounts(),
            'stats'          => $this->materials->stats(),
            'subjects'   => Subject::orderBy('name')->get(['id', 'grade_level_id', 'name']),
        ]);
    }

    public function store(MaterialRequest $request): RedirectResponse
    {
        $this->materials->store($request->file('file'), $request->safe()->except('file'));

        return back();
    }

    /**
     * Note: browsers cannot send files with a real PUT request. The frontend should
     * POST with `_method: 'put'` (Inertia: router.post(url, { _method: 'put', ... })).
     */
    public function update(MaterialRequest $request, TeachingResource $teachingResource): RedirectResponse
    {
        $this->materials->update(
            $teachingResource,
            $request->safe()->except('file'),
            $request->file('file'),
        );

        return back();
    }

    public function destroy(TeachingResource $teachingResource): RedirectResponse
    {
        $this->materials->delete($teachingResource);

        return back();
    }

    public function open(TeachingResource $teachingResource): StreamedResponse
    {
        abort_unless($teachingResource->fileExists(), 404, 'The file is missing from local storage.');

        return $this->materials->open($teachingResource);
    }

    public function download(TeachingResource $teachingResource): StreamedResponse
    {
        abort_unless($teachingResource->fileExists(), 404, 'The file is missing from local storage.');

        return $this->materials->download($teachingResource);
    }
}